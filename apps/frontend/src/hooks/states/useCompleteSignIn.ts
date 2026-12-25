import { STAFF_ROLES } from "@/config";
import useUser from "@/hooks/states/useUser";
import type { AuthResponse } from "@/types/auth.type";
import { resolveRedirectTarget } from "@/utils/resolveRedirectTarget";
import { useRouter, useSearchParams } from "next/navigation";

/** Stores the signed-in user, then opens the page they came for. */
const useCompleteSignIn = () => {
  const { setUser } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();

  return ({ data }: AuthResponse) => {
    if (!data?.token || !data.info) throw new Error("Incomplete auth response");
    setUser({ ...data, isAuthenticated: true });

    const target = resolveRedirectTarget(searchParams.get("redirect"));
    const isStaff = STAFF_ROLES.includes(data.info.role!);
    router.push(isStaff && ["/", "/user"].includes(target) ? "/admin" : target);
  };
};

export default useCompleteSignIn;
