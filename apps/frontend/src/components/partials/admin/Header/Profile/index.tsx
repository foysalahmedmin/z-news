"use client";

import Avatar from "@/components/ui/Avatar";
import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownSeparator,
} from "@/components/ui/Dropdown";
import useUser from "@/hooks/states/useUser";
import { LogOut, User } from "lucide-react";
import Link from "next/link";
import React from "react";

const Profile: React.FC = () => {
  const { user, clearUser } = useUser();
  const { image, name, email, role } = user?.info || {};

  const [isOpen, setIsOpen] = React.useState(false);

  if (!user?.isAuthenticated && !user?.info?._id) return null;

  return (
    <Dropdown isOpen={isOpen} setIsOpen={setIsOpen}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="My account"
        aria-expanded={isOpen}
        className="flex h-11 cursor-pointer items-center gap-2 ps-2"
      >
        <span className="hidden text-end md:block">
          <span className="block text-sm font-semibold">{name}</span>
          <span className="text-muted-foreground block text-xs font-bold capitalize">
            {role}
          </span>
        </span>
        <Avatar name={name} image={image} size={36} />
      </button>
      <DropdownContent className="right-0 left-auto w-64">
        <div className="px-4 py-2">
          <div className="truncate text-sm font-medium">{name}</div>
          <div className="text-muted-foreground truncate text-xs">{email}</div>
        </div>
        <DropdownSeparator />
        <Link
          href="/admin/user/profile"
          onClick={() => setIsOpen(false)}
          className="hover:bg-muted flex min-h-11 items-center gap-2 rounded-md px-4 text-sm"
        >
          <User className="size-4" />
          Profile
        </Link>
        <DropdownItem
          onClick={() => clearUser("/auth/sign-in")}
          className="text-destructive flex min-h-11 items-center gap-2"
        >
          <LogOut className="size-4" />
          Sign out
        </DropdownItem>
      </DropdownContent>
    </Dropdown>
  );
};

export default Profile;
