import nodemailer from 'nodemailer';

const sendEmail = async (email, otp) => {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER, // Your email
      pass: process.env.EMAIL_PASS, // Your App Password (not your login password)
    },
  });

  await transporter.sendMail({
    from: '"Fleww HQ" <no-reply@fleww.com>',
    to: email,
    subject: "Your Verification Code",
    text: `Your OTP is ${otp}. It expires in 10 minutes.`,
  });
};

export default sendEmail;