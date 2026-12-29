import React from 'react';
import {
  BookOpen,
  Briefcase,
  CalendarDays,
  Compass,
  FileText,
  GraduationCap,
  HeartHandshake,
  Home,
  Inbox,
  MessageSquarePlus,
  PawPrint,
  PlusCircle,
  Radar,
  Search,
  Send,
  SlidersHorizontal,
  UserCircle,
  Users,
  Wallet,
} from 'lucide-react';
import type {NavIconKey} from '../../navigation/routeTypes';

export const NavIcon: React.FC<{
  name: NavIconKey;
  className?: string;
}> = ({name, className = 'w-4 h-4'}) => {
  switch (name) {
    case 'home':
      return <Home className={className} aria-hidden="true" />;
    case 'graduation_cap':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'calendar_days':
      return <CalendarDays className={className} aria-hidden="true" />;
    case 'users':
      return <Users className={className} aria-hidden="true" />;
    case 'paw_print':
      return <PawPrint className={className} aria-hidden="true" />;
    case 'book_open':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'search':
      return <Search className={className} aria-hidden="true" />;
    case 'user_circle':
      return <UserCircle className={className} aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase className={className} aria-hidden="true" />;
    case 'heart_handshake':
      return <HeartHandshake className={className} aria-hidden="true" />;
    case 'compass':
      return <Compass className={className} aria-hidden="true" />;
    case 'message_square_plus':
      return <MessageSquarePlus className={className} aria-hidden="true" />;
    case 'plus_circle':
      return <PlusCircle className={className} aria-hidden="true" />;
    case 'radar':
      return <Radar className={className} aria-hidden="true" />;
    case 'sliders':
      return <SlidersHorizontal className={className} aria-hidden="true" />;
    case 'wallet':
      return <Wallet className={className} aria-hidden="true" />;
    case 'send':
      return <Send className={className} aria-hidden="true" />;
    case 'inbox':
      return <Inbox className={className} aria-hidden="true" />;
    case 'file_text':
      return <FileText className={className} aria-hidden="true" />;
    default:
      return <Compass className={className} aria-hidden="true" />;
  }
};
