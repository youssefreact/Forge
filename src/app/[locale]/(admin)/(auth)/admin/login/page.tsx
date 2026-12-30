import type { Metadata } from 'next';
import SignInForm from '@/app/[locale]/(admin)/components/loginForm'
import { setRequestLocale } from 'next-intl/server';
import React from 'react'

export const metadata: Metadata = {
  title: 'Admin Sign In | The Forge',
  robots: {
    index: false,
    follow: false,
  },
};

interface LoginPageProps {
  params: Promise<{ locale: string }>;
}

export default async function LoginPage({ params }: LoginPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <div><SignInForm/></div>
  )
}