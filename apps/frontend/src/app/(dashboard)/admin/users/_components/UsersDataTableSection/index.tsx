"use client";

import RowActions from "@/components/partials/admin/RowActions";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import Avatar from "@/components/ui/Avatar";
import type { TColumn } from "@/components/ui/DataTable";
import DataTable from "@/components/ui/DataTable";
import useUser from "@/hooks/states/useUser";
import type { TUser } from "@/types/admin-user.type";
import Link from "next/link";

type UsersDataTableSectionProps = {
  data?: TUser[];
  isLoading: boolean;
  isError: boolean;
  onEdit: (row: TUser) => void;
  onDelete: (row: TUser) => void;
};

const UsersDataTableSection: React.FC<UsersDataTableSectionProps> = ({
  data = [],
  isLoading,
  isError,
  onEdit,
  onDelete,
}) => {
  const { user } = useUser();
  const role = user?.info?.role;

  const columns: TColumn<TUser>[] = [
    {
      name: "Name",
      field: "name",
      isSortable: true,
      isSearchable: true,
      searchFields: ["name", "email"],
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.name} image={row.image} size={40} />
          <div className="min-w-0">
            <Link
              href={`/admin/users/${row._id}`}
              className="font-medium hover:underline"
            >
              {row.name}
            </Link>
            <p className="text-muted-foreground truncate text-xs">
              {row.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      name: "Role",
      field: "role",
      isSortable: true,
      cell: ({ row }) => (
        <span className="capitalize">{row.role?.replace("-", " ")}</span>
      ),
    },
    {
      name: "Status",
      field: "status",
      isSortable: true,
      cell: ({ row }) => (
        <StatusBadge status={row.status === "blocked" ? "blocked" : "active"} />
      ),
    },
    {
      name: "Actions",
      field: "_id",
      cell: ({ row }) => {
        const canChange =
          (role === "super-admin" && row.role !== "super-admin") ||
          (role === "admin" && !["super-admin", "admin"].includes(row.role));

        return (
          <RowActions
            viewUrl={`/admin/users/${row._id}`}
            onEdit={canChange ? () => onEdit(row) : undefined}
            onDelete={canChange ? () => onDelete(row) : undefined}
          />
        );
      },
    },
  ];

  return (
    <DataTable
      status={isLoading ? "loading" : isError ? "error" : "success"}
      columns={columns}
      data={data}
    />
  );
};

export default UsersDataTableSection;
