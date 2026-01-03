import React from 'react';
import Sidebar from './Sidebar';

const Layout = ({ children }) => {
  return (
    <div className="min-h-screen relative text-white">
      {/* Background Ambience - purely decorative big blobs */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-purple-900/30 blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-blue-900/20 blur-[100px]"></div>
        <div className="absolute top-[30%] left-[40%] w-[300px] h-[300px] rounded-full bg-cyan-900/10 blur-[80px]"></div>
      </div>

      <Sidebar />

      {/* Main Content Area */}
      <main className="lg:ml-64 min-h-screen p-4 lg:p-8 transition-all duration-300">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
