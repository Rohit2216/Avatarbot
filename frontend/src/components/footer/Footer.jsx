import React from "react";

const Footer = () => {
  return (
    <footer className="bg-white border-t border-gray-200 text-center py-6 mt-auto">
      <div className="max-w-7xl mx-auto px-4">
        <p className="text-sm text-gray-600">
          © {new Date().getFullYear()}{" "}
          <span className="font-semibold text-teal-600">Avatarbot.in</span>. All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
