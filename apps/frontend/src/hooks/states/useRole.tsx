import useUser from "./useUser";

/**
 * What the signed-in person may do in the admin panel. The server decides; this
 * only keeps buttons away that would end in a refusal. `role` is "" at first.
 */
const useRole = () => {
  const { user } = useUser();
  const role = user?.info?.role || "";
  const isAdmin = ["super-admin", "admin"].includes(role);

  return {
    role,
    userId: user?.info?._id,
    isAdmin,
    /** Works with everyone's records and may publish. */
    isEditorial: isAdmin || role === "editor",
  };
};

export default useRole;
