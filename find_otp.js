const mongoose = require('mongoose');

const MONGO_URI = 'mongodb+srv://manav88:manav88@manav.yr1kgau.mongodb.net/fleww?retryWrites=true&w=majority';

async function findOTP(email) {
  try {
    await mongoose.connect(MONGO_URI);
    const user = await mongoose.connection.db.collection('users').findOne({ email });
    if (user) {
      console.log(`OTP for ${email}: ${user.otp}`);
    } else {
      console.log(`User ${email} not found`);
    }
  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
}

const email = process.argv[2];
if (!email) {
  console.log('Please provide an email');
  process.exit(1);
}

findOTP(email);
