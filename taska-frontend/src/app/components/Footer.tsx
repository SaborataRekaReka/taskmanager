export default function Footer() {
  return (
    <footer className="w-full py-4 text-xs text-gray-500">
      <div className="max-w-[calc(100%-48px)] mx-auto flex items-center justify-between px-0">
        <div className="flex items-center space-x-6">
          <a href="#" className="hover:text-gray-700">
            Privacy Policy
          </a>
          <a href="#" className="hover:text-gray-700">
            Term and Conditions
          </a>
          <a href="#" className="hover:text-gray-700">
            Cookies Policy
          </a>
        </div>
        <span className="text-[#7F7F7F]">
          Copyright © 2024 TASKA. All rights reserved.
        </span>
      </div>
    </footer>
  );
}
