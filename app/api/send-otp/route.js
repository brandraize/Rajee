import { NextResponse } from 'next/server';
import sgMail from '@sendgrid/mail';
import { db } from '@/configuration/firebase-admin';

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendOTPEmail(email, otp) {
  const msg = {
    to: email,
    from: process.env.FROM_EMAIL,
    subject: 'Your OTP Code',
    text: `Your OTP is ${otp}. It expires in 10 minutes.`,
    html: `<p>Your OTP is <b>${otp}</b>. It expires in 10 minutes.</p>`,
  };
  await sgMail.send(msg);
}

export async function POST(request) {
  try {
    const { email, name, phone, password } = await request.json();
    
    if (!email || !name) {
      return NextResponse.json(
        { success: false, message: 'Name and email required' },
        { status: 400 }
      );
    }

    const otp = generateOTP();
    const otpExpiry = new Date();
    otpExpiry.setMinutes(otpExpiry.getMinutes() + 10);

    await db.collection('otp_temp').doc(email).set({
      otp,
      otpExpiry,
      name,
      email,
      phone,
      password
    });

    await sendOTPEmail(email, otp);

    return NextResponse.json({ success: true, message: 'OTP sent to email' });
  } catch (err) {
    console.error('Send OTP error:', err);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: 500 }
    );
  }
}
