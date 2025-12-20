import { NextResponse } from 'next/server';
import { auth, db } from '@/configuration/firebase-admin';

export async function POST(request) {
  try {
    const { email, otp } = await request.json();
    
    if (!email || !otp) {
      return NextResponse.json(
        { success: false, message: 'Email and OTP required' },
        { status: 400 }
      );
    }

    const otpDoc = await db.collection('otp_temp').doc(email).get();
    
    if (!otpDoc.exists) {
      return NextResponse.json(
        { success: false, message: 'OTP not found' },
        { status: 404 }
      );
    }

    const data = otpDoc.data();
    
    if (data.otp !== otp) {
      return NextResponse.json(
        { success: false, message: 'Invalid OTP' },
        { status: 400 }
      );
    }
    
    if (data.otpExpiry.toDate() < new Date()) {
      return NextResponse.json(
        { success: false, message: 'OTP expired' },
        { status: 400 }
      );
    }

    let userRecord;
    try {
      userRecord = await auth.getUserByEmail(email);
    } catch (err) {
      userRecord = await auth.createUser({
        email,
        password: data.password,
        displayName: data.name,
        phoneNumber: data.phone || undefined,
      });
    }

    await db.collection('users').doc(userRecord.uid).set({
      name: data.name,
      email,
      phone: data.phone || '',
      verified: true,
      createdAt: new Date(),
    });

    await db.collection('otp_temp').doc(email).delete();

    return NextResponse.json({
      success: true,
      message: 'Email verified successfully',
      uid: userRecord.uid
    });
  } catch (err) {
    console.error('Verify OTP error:', err);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: 500 }
    );
  }
}
