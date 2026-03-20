export default function Footer() {
  const currentYear = new Date().getFullYear();
  
  return (
    <footer className="bg-white border-t border-gray-200 py-4">
      <div className="container mx-auto px-4">
        <p className="text-center text-gray-500 text-sm">
          © {currentYear} 전기공사 자재 발주 시스템. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
