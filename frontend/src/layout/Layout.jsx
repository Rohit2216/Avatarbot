import React, { useState, useRef } from "react";
import Sidebar from "../components/sidebar/Sidebar";
import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";
import { Outlet } from "react-router-dom";

const Layout = () => {
  const [isSidebarVisible, setSidebarVisible] = useState(false);
  const sidebarRef = useRef(null);

  const handleWrapperClick = (e) => {
    if (
      isSidebarVisible &&
      sidebarRef.current &&
      !sidebarRef.current.contains(e.target)
    ) {
      setSidebarVisible(false);
    }
  };

  return (
    <div
      className="flex h-screen w-full overflow-hidden bg-gray-50"
      onClick={handleWrapperClick}
    >
      <aside
        ref={sidebarRef}
        className={`fixed top-0 left-0 z-40 h-full transform transition-transform duration-300
          ${isSidebarVisible ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0 md:relative md:w-64 w-64`}
      >
        <Sidebar isOpen={isSidebarVisible} setIsOpen={setSidebarVisible} />
      </aside>

      <div className="flex flex-col flex-1 min-w-0 w-full">
        <header className="sticky top-0 z-30 w-full bg-white shadow-sm">
          <Header
            setSidebarOpen={setSidebarVisible}
            sidebarOpen={isSidebarVisible}
          />
        </header>

        <div className="border-t border-cyan-600 w-full" />

        <main className="flex-1 w-full overflow-y-auto bg-gray-50">
          <div className="m-0 p-0 w-full h-full">
            <Outlet />
          </div>
        </main>

        <footer className="bg-white border-t border-gray-200 w-full">
          <Footer />
        </footer>
      </div>
    </div>
  );
};

export default Layout;
