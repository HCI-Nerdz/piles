import type { Metadata } from 'next';
import './globals.css';
import { PilesClient } from './PilesClient';

export const metadata: Metadata = {
  title: 'Piles · Next.js',
  description: 'Canvas email with sentiment signals',
};

export default function Page() {
  return (
    <main>
      <h1>Piles (Next.js)</h1>
      <PilesClient />
    </main>
  );
}
