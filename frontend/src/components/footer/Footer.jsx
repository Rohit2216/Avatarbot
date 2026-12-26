import React from "react";

// const Footer = () => {
//   return (
//     <footer className="bg-white border-t border-gray-200 text-center py-6 mt-auto">
//       <div className="max-w-7xl mx-auto px-4">
//         <p className="text-sm text-gray-600">
//           © {new Date().getFullYear()}{" "}
//           <span className="font-semibold text-teal-600">Hexedge.in</span>. All rights reserved.
//         </p>
//       </div>
//     </footer>
//   );
// };

const Footer = () => {
  return (
    <footer className="bg-white border-t border-gray-200 text-center py-6 mt-auto">
      <div className="max-w-7xl mx-auto px-4">
        <p className="text-sm text-gray-600">
          © {new Date().getFullYear()}{" "}
          <a
            href="https://hexedge.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-teal-600 hover:text-teal-700 transition-colors"
          >
            Hexedge.in
          </a>
          . All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
