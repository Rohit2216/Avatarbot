import React, { useState } from "react";
import {
  Menu,
  X,
  LogOut,
  ChevronDown,
  User,
  Settings,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const Header = ({ setSidebarOpen }) => {
  const { user, signOut } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);

  const storedEmail = localStorage.getItem("email") || localStorage.getItem("userEmail");
  const displayEmail = user?.email || storedEmail || "User";
  const displayName = user?.name || displayEmail.split("@")[0] || "User";

  const userInitials = displayName !== "User"
    ? displayName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
    : "U";

  const handleSignOut = () => {
    setShowDropdown(false);
    signOut();
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
      <div className="flex justify-between items-center px-4 py-3 md:px-6 lg:px-8">
        <div className="flex items-center gap-3 md:gap-4">
          <button
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="md:hidden text-gray-600 hover:text-teal-600 p-2 rounded-lg hover:bg-gray-100 transition-all duration-200"
            aria-label="Toggle sidebar"
          >
            <Menu size={22} />
          </button>

          <div className="hidden md:block">
            <h2 className="text-sm font-semibold text-gray-800">
              Welcome back ! 👋
            </h2>
            <p className="text-xs text-gray-500">
              Here's what's happening with your devices today
            </p>
          </div>

          <div className="md:hidden">
            <h2 className="text-xs font-semibold text-gray-800">
              Hey, {displayName.split(" ")[0]}! 👋
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          <button
            className="hidden sm:flex relative p-2 text-gray-600 hover:text-teal-600 hover:bg-gray-100 rounded-lg transition-all duration-200"
            aria-label="Notifications"
          >
          </button>

          <div className="relative">
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="flex items-center gap-2 md:gap-3 p-1.5 md:p-2 rounded-lg hover:bg-gray-100 transition-all duration-200 group"
            >
              <div className="hidden md:flex flex-col items-end mr-1">
                <span className="text-sm font-semibold text-gray-800 group-hover:text-teal-600 transition-colors">
                  {displayEmail}
                </span>
                <span className="text-xs text-gray-500">Administrator</span>
              </div>

              <div className="w-9 h-9 md:w-9 md:h-9 rounded-full bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center text-white font-bold shadow-md ring-2 ring-white group-hover:ring-teal-100 transition-all">
                {userInitials}
              </div>

              <ChevronDown
                size={16}
                className={`hidden md:block text-gray-500 transition-transform duration-200 ${showDropdown ? "rotate-180" : ""}`}
              />
            </button>

            {showDropdown && (
              <>
                <div
                  className="md:hidden fixed inset-0 bg-black/50 bg-opacity-25 z-40"
                  onClick={() => setShowDropdown(false)}
                />

                <div className="absolute right-0 w-64 bg-white rounded-lg shadow-xl border border-gray-200 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="md:hidden px-4 py-3 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-800">
                      {displayName}
                    </p>
                    <p className="text-xs text-gray-500">{displayEmail}</p>
                  </div>

                  <button
                    onClick={() => {
                      setShowDropdown(false);
                      alert("Profile clicked");
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <User size={15} className="text-gray-500" />
                    <span>My Profile</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowDropdown(false);
                      alert("Settings clicked");
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <Settings size={16} className="text-gray-500" />
                    <span>Settings</span>
                  </button>

                  <div className="border-t border-gray-100 my-1"></div>

                  <button
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut size={16} />
                    <span className="font-medium">Sign Out</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
