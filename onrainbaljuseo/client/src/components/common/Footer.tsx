import React from 'react';

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();
  
  return (
    <footer className="bg-white border-t border-gray-200 py-8 mt-8">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="mb-4 md:mb-0">
            <p className="text-gray-700 font-medium text-sm md:text-base">주식회사 에스에스전력</p>
            <p className="text-gray-500 text-xs md:text-sm mt-1">에스에스전력 자재발주시스템</p>
          </div>
          <div className="flex flex-col items-center md:items-end">
            <p className="text-gray-500 text-xs md:text-sm">&copy; {currentYear} 모든 권리 보유</p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;