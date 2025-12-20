import { ReactNode } from 'react';
import { Header } from './Header';
import { Footer } from './Footer';
import { JarvisChat } from '../JarvisChat';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <JarvisChat />
    </div>
  );
}
