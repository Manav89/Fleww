import asyncHandler from "express-async-handler";
import Property from "../models/Property.js";

const safeNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const parseAmenities = (rawAmenities) => {
  if (rawAmenities == null) return [];

  let values = rawAmenities;
  if (typeof rawAmenities === "string") {
    try {
      const parsed = JSON.parse(rawAmenities);
      values = Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      values = rawAmenities.split(",");
    }
  }

  if (!Array.isArray(values)) values = [values];

  return [...new Set(values
    .map((item) => String(item || "").trim().toLowerCase())
    .filter(Boolean))];
};

const toBBoxFromCenter = (lat, lng, radiusKm) => {
  const latDelta = radiusKm / 111;
  const lngDelta = radiusKm / (111 * Math.max(Math.cos((lat * Math.PI) / 180), 0.01));
  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLng: lng - lngDelta,
    maxLng: lng + lngDelta,
  };
};

export const createProperty = async (req, res) => {
  try {
    // 1. Role Security
    if (req.user.role === "admin" || req.user.role === "superadmin") {
      return res.status(403).json({
        message: "Management accounts cannot create listings. Use a Host account.",
      });
    }

    if (!req.user || !req.user.isHostApproved) {
      return res.status(403).json({
        message: "Access Denied: Your host status is not approved.",
      });
    }

    const {
      title,
      location,
      addressLine1,
      addressLine2,
      city,
      state,
      pincode,
      price,
      description,
      remainingImages,
      propertyType,
      maxGuests,
      amenities,
      latitude,
      longitude,
    } = req.body;
    const normalizedAddress = {
      addressLine1: String(addressLine1 || "").trim(),
      addressLine2: String(addressLine2 || "").trim(),
      city: String(city || "").trim(),
      state: String(state || "").trim(),
      pincode: String(pincode || "").trim(),
    };
    const hasStructuredAddress = Boolean(
      normalizedAddress.addressLine1 ||
        normalizedAddress.city ||
        normalizedAddress.state ||
        normalizedAddress.pincode,
    );
    const formattedLocation = hasStructuredAddress
      ? [
          normalizedAddress.addressLine1,
          normalizedAddress.addressLine2,
          normalizedAddress.city,
          normalizedAddress.state,
          normalizedAddress.pincode,
        ]
          .filter(Boolean)
          .join(", ")
      : String(location || "").trim();
    let images = [];
    const parsedAmenities = parseAmenities(amenities);
    const parsedMaxGuests = safeNumber(maxGuests);
    const lat = safeNumber(latitude);
    const lng = safeNumber(longitude);
    let coordinates;

    if ((latitude || longitude) && (lat == null || lng == null)) {
      return res.status(400).json({ message: "Both latitude and longitude must be valid numbers." });
    }
    if (lat != null && lng != null) {
      coordinates = { lat, lng };
    }

    // 2. Handle Existing URL Images (from the frontend state)
    if (remainingImages) {
      try {
        const parsedUrls = JSON.parse(remainingImages);
        images = Array.isArray(parsedUrls) ? parsedUrls : [parsedUrls];
      } catch (e) {
        images = Array.isArray(remainingImages) ? remainingImages : [remainingImages];
      }
    }

    // 3. Handle Newly Uploaded Files
    if (req.files && req.files.length > 0) {
      const filePaths = req.files.map((file) => file.path.replace(/\\/g, "/"));
      images = [...images, ...filePaths];
    }

    if (!formattedLocation) {
      return res.status(400).json({ message: "Location details are required." });
    }

    // 4. Create Property (Host ID is required by Schema)
    const property = await Property.create({
      title,
      location: formattedLocation,
      addressLine1: normalizedAddress.addressLine1 || undefined,
      addressLine2: normalizedAddress.addressLine2 || undefined,
      city: normalizedAddress.city || undefined,
      state: normalizedAddress.state || undefined,
      pincode: normalizedAddress.pincode || undefined,
      price: Number(price),
      description,
      propertyType: propertyType || "apartment",
      maxGuests: parsedMaxGuests && parsedMaxGuests > 0 ? parsedMaxGuests : 1,
      amenities: parsedAmenities,
      coordinates,
      images,
      host: req.user._id,
    });

    res.status(201).json(property);
  } catch (err) {
    console.error("Create Property Error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const getProperties = asyncHandler(async (req, res) => {
  const {
    q,
    where,
    minPrice,
    maxPrice,
    guestCount,
    propertyType,
    amenities,
    minLat,
    maxLat,
    minLng,
    maxLng,
    lat,
    lng,
    radiusKm,
    sortBy,
  } = req.query;

  const query = {};
  const minPriceNum = safeNumber(minPrice);
  const maxPriceNum = safeNumber(maxPrice);
  const guestCountNum = safeNumber(guestCount);
  const minLatNum = safeNumber(minLat);
  const maxLatNum = safeNumber(maxLat);
  const minLngNum = safeNumber(minLng);
  const maxLngNum = safeNumber(maxLng);
  const latNum = safeNumber(lat);
  const lngNum = safeNumber(lng);
  const radiusNum = safeNumber(radiusKm) || 10;

  const rawSearch = String(where || q || "").trim();
  if (rawSearch) {
    const searchRegex = new RegExp(rawSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = [
      { title: searchRegex },
      { city: searchRegex },
      { pincode: searchRegex },
      { location: searchRegex },
    ];
  }

  if (minPriceNum != null || maxPriceNum != null) {
    query.price = {};
    if (minPriceNum != null) query.price.$gte = minPriceNum;
    if (maxPriceNum != null) query.price.$lte = maxPriceNum;
  }

  if (guestCountNum != null && guestCountNum > 0) {
    query.maxGuests = { $gte: guestCountNum };
  }

  if (propertyType && String(propertyType).trim() && propertyType !== "all") {
    query.propertyType = String(propertyType).trim().toLowerCase();
  }

  const parsedAmenities = parseAmenities(amenities);
  if (parsedAmenities.length > 0) {
    query.amenities = { $all: parsedAmenities };
  }

  if (
    minLatNum != null &&
    maxLatNum != null &&
    minLngNum != null &&
    maxLngNum != null
  ) {
    query["coordinates.lat"] = { $gte: Math.min(minLatNum, maxLatNum), $lte: Math.max(minLatNum, maxLatNum) };
    query["coordinates.lng"] = { $gte: Math.min(minLngNum, maxLngNum), $lte: Math.max(minLngNum, maxLngNum) };
  } else if (latNum != null && lngNum != null && radiusNum > 0) {
    const box = toBBoxFromCenter(latNum, lngNum, radiusNum);
    query["coordinates.lat"] = { $gte: box.minLat, $lte: box.maxLat };
    query["coordinates.lng"] = { $gte: box.minLng, $lte: box.maxLng };
  }

  const sortMap = {
    latest: { createdAt: -1 },
    priceAsc: { price: 1 },
    priceDesc: { price: -1 },
  };

  const properties = await Property.find(query)
    .sort(sortMap[String(sortBy)] || sortMap.latest)
    .populate("host", "name email role");
  res.json(properties);
});

export const getPropertyById = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id).populate("host", "name email");
    if (!property) return res.status(404).json({ message: "Not found" });
    res.json(property);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getHostProperties = asyncHandler(async (req, res) => {
  if (!req.user) return res.status(401).json({ message: "Not authorized" });
  if (req.user.role !== "host" || !req.user.isHostApproved) {
    return res
      .status(403)
      .json({ message: "Access denied: Approved host account required." });
  }
  const properties = await Property.find({ host: req.user._id }).sort("-createdAt");
  res.json(properties);
});

export const updateProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: "Not found" });

    if (property.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Forbidden: You don't own this listing." });
    }

    const {
      title,
      description,
      price,
      location,
      addressLine1,
      addressLine2,
      city,
      state,
      pincode,
      remainingImages,
      propertyType,
      maxGuests,
      amenities,
      latitude,
      longitude,
    } = req.body;
    const parsedMaxGuests = safeNumber(maxGuests);
    const parsedAmenities = parseAmenities(amenities);
    const lat = safeNumber(latitude);
    const lng = safeNumber(longitude);
    
    const hasAddressUpdate = [
      addressLine1,
      addressLine2,
      city,
      state,
      pincode,
    ].some((value) => typeof value !== "undefined");
    const normalizedAddress = {
      addressLine1: String(addressLine1 || "").trim(),
      addressLine2: String(addressLine2 || "").trim(),
      city: String(city || "").trim(),
      state: String(state || "").trim(),
      pincode: String(pincode || "").trim(),
    };
    const formattedLocation = hasAddressUpdate
      ? [
          normalizedAddress.addressLine1,
          normalizedAddress.addressLine2,
          normalizedAddress.city,
          normalizedAddress.state,
          normalizedAddress.pincode,
        ]
          .filter(Boolean)
          .join(", ")
      : String(location || "").trim();

    property.title = title || property.title;
    property.description = description || property.description;
    property.price = price ? Number(price) : property.price;
    if (formattedLocation) {
      property.location = formattedLocation;
    }
    if (hasAddressUpdate) {
      property.addressLine1 = normalizedAddress.addressLine1 || undefined;
      property.addressLine2 = normalizedAddress.addressLine2 || undefined;
      property.city = normalizedAddress.city || undefined;
      property.state = normalizedAddress.state || undefined;
      property.pincode = normalizedAddress.pincode || undefined;
    }
    property.propertyType = propertyType || property.propertyType;
    property.maxGuests = parsedMaxGuests && parsedMaxGuests > 0 ? parsedMaxGuests : property.maxGuests;
    property.amenities = parsedAmenities.length > 0 || amenities === "" ? parsedAmenities : property.amenities;

    if (latitude === "" && longitude === "") {
      property.coordinates = undefined;
    } else if ((latitude || longitude) && (lat == null || lng == null)) {
      return res.status(400).json({ message: "Both latitude and longitude must be valid numbers." });
    } else if (lat != null && lng != null) {
      property.coordinates = { lat, lng };
    }

    // Handle Image Updates
    if (req.body.remainingImages) {
      try {
        const parsedImages = JSON.parse(req.body.remainingImages);
        property.images = Array.isArray(parsedImages) ? parsedImages : [parsedImages];
      } catch (e) {
        property.images = Array.isArray(req.body.remainingImages) ? req.body.remainingImages : [req.body.remainingImages];
      }
    }

    if (req.files && req.files.length > 0) {
      const newPaths = req.files.map((file) => file.path.replace(/\\/g, "/"));
      property.images = [...property.images, ...newPaths];
    }

    await property.save();
    res.json(property);
  } catch (err) {
    res.status(500).json({ message: "Update failed", error: err.message });
  }
};

export const deleteProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);
  if (!property) return res.status(404).json({ message: "Not found" });

  const isManager = req.user.role === "admin" || req.user.role === "superadmin";
  const isOwner = property.host.toString() === req.user._id.toString();

  if (!isOwner && !isManager) {
    return res.status(403).json({
      message: "You can only delete your own listings unless you are admin.",
    });
  }

  await property.deleteOne();
  res.json({ message: "Property removed" });
});
