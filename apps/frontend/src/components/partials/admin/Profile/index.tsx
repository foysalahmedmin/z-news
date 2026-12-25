"use client";

import DetailHeader from "@/components/partials/admin/DetailHeader";
import DetailList from "@/components/partials/admin/DetailList";
import Loader from "@/components/partials/admin/Loader";
import NewsList from "@/components/partials/admin/NewsList";
import PageHeader from "@/components/partials/admin/PageHeader";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import Avatar from "@/components/ui/Avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { fetchSelf, fetchUser } from "@/services/admin-user.service";
import { formatDateEn } from "@/utils/formatDate";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import AccountForm from "./AccountForm";
import PasswordForm from "./PasswordForm";

const WRITERS = ["super-admin", "admin", "editor", "author"];

/** One's own account, or with `isUserView` the user in the address. */
const Profile = ({ isUserView }: { isUserView?: boolean }) => {
  const { id = "" } = useParams<{ id: string }>();

  const { data, isLoading } = useQuery({
    queryKey: ["user", isUserView ? id : "self"],
    queryFn: () => (isUserView ? fetchUser(id) : fetchSelf()),
  });
  const user = data?.data;

  if (isLoading) return <Loader />;

  if (!user) {
    return (
      <p role="alert" className="text-muted-foreground py-16 text-center">
        This account could not be opened. It may have been deleted.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        name={isUserView ? "User" : "Profile"}
        breadcrumbs={
          isUserView
            ? [
                { index: 0, name: "Users", path: "/admin/users" },
                { index: 1, name: user.name },
              ]
            : undefined
        }
      />

      <Card>
        <CardContent className="space-y-6">
          <DetailHeader
            media={<Avatar name={user.name} image={user.image} size={80} />}
            title={user.name}
            meta={[user.email]}
            badges={
              <>
                <StatusBadge status={user.role} />
                <StatusBadge
                  status={user.status === "blocked" ? "blocked" : "active"}
                />
                {user.is_verified && <StatusBadge status="verified" />}
              </>
            }
          />
          <DetailList
            items={[
              ["ID", user._id],
              [
                "Password changed",
                user.password_changed_at &&
                  formatDateEn(user.password_changed_at),
              ],
            ]}
          />
        </CardContent>
      </Card>

      {!isUserView && (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Name and picture</CardTitle>
            </CardHeader>
            <CardContent>
              <AccountForm account={user} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Password</CardTitle>
            </CardHeader>
            <CardContent>
              <PasswordForm />
            </CardContent>
          </Card>
        </div>
      )}

      {WRITERS.includes(user.role) && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Articles</h2>
          <NewsList author={user._id} />
        </section>
      )}
    </div>
  );
};

export default Profile;
