const formatDate = (value) => {
  const date = new Date(value);
  return date.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatMoney = (value) => {
  const amount = Number(value || 0);
  return amount.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
};

const bookingLabel = (booking, property) => {
  const title = property?.title || "your stay";
  const checkIn = formatDate(booking.checkIn);
  const checkOut = formatDate(booking.checkOut);
  return `${title} (${checkIn} - ${checkOut})`;
};

export const buildBookingConfirmationMessage = (booking, property) => {
  const label = bookingLabel(booking, property);
  return {
    subject: "Booking confirmed",
    body: `Your booking is confirmed for ${label}. Total: ${formatMoney(
      booking.totalPrice,
    )}. Booking ID: ${booking._id}. We'll send reminders and check-in details soon.`,
  };
};

export const buildReminderMessage = (booking, property, hours) => {
  const label = bookingLabel(booking, property);
  return {
    subject: `Upcoming stay in ${hours} hours`,
    body: `Reminder: ${label} starts in ${hours} hours. Need anything? Reply in Fleww chat and your host will assist.`,
  };
};

export const buildCheckInMessage = (booking, property) => {
  const title = property?.title || "your stay";
  const location = property?.location || "the property location";
  const checkIn = formatDate(booking.checkIn);
  return {
    subject: "Check-in instructions",
    body: `Check-in instructions for ${title} on ${checkIn}: location ${location}. Please arrive after 2:00 PM unless your host says otherwise. Use Fleww chat for access details.`,
  };
};
