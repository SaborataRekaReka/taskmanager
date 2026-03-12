import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import ClientLayout from './ClientLayout';
import { FilterProvider } from "./components/Filter";
import { PersistentTasksProvider } from "./contexts/PersistentTasksContext";
import { SelectedListProvider } from "./contexts/SelectedListContext";

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Taska - Task Management App',
  description: 'A simple task management application',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <SelectedListProvider>
          <PersistentTasksProvider>
            <FilterProvider>
              <ClientLayout>
                {children}
              </ClientLayout>
            </FilterProvider>
          </PersistentTasksProvider>
        </SelectedListProvider>
      </body>
    </html>
  );
}
