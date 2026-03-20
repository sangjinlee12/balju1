import React from 'react';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import {
  Home,
  PackageSearch,
  ListOrdered,
  Settings,
} from 'lucide-react';

const Header: React.FC = () => {
  const [location] = useLocation();

  return (
    <header className="border-b">
      <div className="container mx-auto px-4 py-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center">
            <Link href="/">
              <span className="text-2xl font-bold mr-8 cursor-pointer">전기자재 발주관리</span>
            </Link>
            
            <nav className="hidden md:flex space-x-4">
              <NavLink href="/" icon={<Home className="h-4 w-4 mr-1" />} active={location === "/"}>
                홈
              </NavLink>
              <NavLink 
                href="/material-categories" 
                icon={<PackageSearch className="h-4 w-4 mr-1" />}
                active={location === "/material-categories"}
              >
                자재 카테고리
              </NavLink>
              <NavLink 
                href="/order-history" 
                icon={<ListOrdered className="h-4 w-4 mr-1" />}
                active={location === "/order-history"}
              >
                발주 내역
              </NavLink>
              <NavLink 
                href="/settings" 
                icon={<Settings className="h-4 w-4 mr-1" />}
                active={location === "/settings"}
              >
                설정
              </NavLink>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
};

interface NavLinkProps {
  href: string;
  icon: React.ReactNode;
  active: boolean;
  children: React.ReactNode;
}

const NavLink: React.FC<NavLinkProps> = ({ href, icon, active, children }) => {
  return (
    <Link href={href}>
      <span className={`inline-flex items-center px-2 py-1 rounded text-sm cursor-pointer ${
        active 
          ? 'text-primary font-medium' 
          : 'text-gray-600 hover:text-primary hover:bg-gray-100'
      }`}>
        {icon}
        {children}
      </span>
    </Link>
  );
};

export default Header;