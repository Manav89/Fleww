import Booking from "../models/Booking.js";
import Property from "../models/Property.js";
import {
  buildBookingConfirmationMessage,
  buildCheckInMessage,
  buildReminderMessage,
} from "../utils/bookingMessages.js";
import { sendMultiChannelNotification } from "../utils/notificationService.js";

const HOURS = 60 * 60 * 1000;

const buildCheckInAnchor = (checkIn) => {
  const date = new Date(checkIn);
  date.setHours(12, 0, 0, 0);
  return date;
};

const buildMorningAnchor = (checkIn) => {
  const date = new Date(checkIn);
  date.setHours(9, 0, 0, 0);
  return date;
};

const shouldSend = (now, target, sentAt) => {
  if (sentAt) return false;
  return now >= target;
};

const sendNotification = async ({
  booking,
  property,
  messageBuilder,
  updatePath,
}) => {
  const { subject, body } = messageBuilder(booking, property);
  await sendMultiChannelNotification({
    email: booking.primaryGuestContact?.email,
    mobile: booking.primaryGuestContact?.mobile,
    subject,
    body,
  });
  await Booking.updateOne(
    { _id: booking._id },
    { $set: { [updatePath]: new Date() } },
  );
};

export const runNotificationSweep = async () => {
  const now = new Date();
  const upcoming = await Booking.find({
    status: "confirmed",
    isPaid: true,
    checkIn: { $gte: new Date(now.getTime() - 24 * HOURS) },
  })
    .select(
      "checkIn checkOut totalPrice primaryGuestContact notificationStatus property",
    )
    .lean();

  if (!upcoming.length) return;

  const propertyIds = upcoming
    .map((booking) => booking.property)
    .filter(Boolean);

  const properties = await Property.find({ _id: { $in: propertyIds } })
    .select("title location")
    .lean();

  const propertyMap = new Map(
    properties.map((property) => [String(property._id), property]),
  );

  for (const booking of upcoming) {
    const property = propertyMap.get(String(booking.property));
    const checkInAnchor = buildCheckInAnchor(booking.checkIn);
    const reminder48Target = new Date(checkInAnchor.getTime() - 48 * HOURS);
    const reminder24Target = new Date(checkInAnchor.getTime() - 24 * HOURS);
    const checkInTarget = buildMorningAnchor(booking.checkIn);

    if (!booking.notificationStatus?.confirmationSentAt) {
      await sendNotification({
        booking,
        property,
        messageBuilder: buildBookingConfirmationMessage,
        updatePath: "notificationStatus.confirmationSentAt",
      });
    }

    if (
      shouldSend(now, reminder48Target, booking.notificationStatus?.reminder48hSentAt)
    ) {
      await sendNotification({
        booking,
        property,
        messageBuilder: (b, p) => buildReminderMessage(b, p, 48),
        updatePath: "notificationStatus.reminder48hSentAt",
      });
    }

    if (
      shouldSend(now, reminder24Target, booking.notificationStatus?.reminder24hSentAt)
    ) {
      await sendNotification({
        booking,
        property,
        messageBuilder: (b, p) => buildReminderMessage(b, p, 24),
        updatePath: "notificationStatus.reminder24hSentAt",
      });
    }

    if (shouldSend(now, checkInTarget, booking.notificationStatus?.checkInSentAt)) {
      await sendNotification({
        booking,
        property,
        messageBuilder: buildCheckInMessage,
        updatePath: "notificationStatus.checkInSentAt",
      });
    }
  }
};

export const startNotificationScheduler = () => {
  const intervalMinutes = Number(process.env.NOTIFICATION_SWEEP_MINUTES || 60);
  const intervalMs = Math.max(5, intervalMinutes) * 60 * 1000;

  runNotificationSweep().catch((error) => {
    console.error("[notify] Initial sweep failed:", error.message);
  });

  setInterval(() => {
    runNotificationSweep().catch((error) => {
      console.error("[notify] Sweep failed:", error.message);
    });
  }, intervalMs);
};

export const sendBookingConfirmation = async (booking, property) => {
  if (booking.notificationStatus?.confirmationSentAt) return;
  const { subject, body } = buildBookingConfirmationMessage(booking, property);
  await sendMultiChannelNotification({
    email: booking.primaryGuestContact?.email,
    mobile: booking.primaryGuestContact?.mobile,
    subject,
    body,
  });
  await Booking.updateOne(
    { _id: booking._id },
    { $set: { "notificationStatus.confirmationSentAt": new Date() } },
  );
};
