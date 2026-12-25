"use client";

import { ENV } from "@/config";
import useCompleteSignIn from "@/hooks/states/useCompleteSignIn";
import { googleSignIn } from "@/services/auth.service";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { toast } from "react-toastify";

const FAILED = "Google দিয়ে সাইন ইন করা যায়নি। আবার চেষ্টা করুন।";

const GoogleSignIn: React.FC = () => {
  const completeSignIn = useCompleteSignIn();

  if (!ENV.google_client_id) return null;

  return (
    <div>
      <div className="text-muted-foreground mb-5 flex items-center gap-3 text-sm">
        <hr className="flex-1" />
        অথবা
        <hr className="flex-1" />
      </div>
      <div className="flex justify-center">
        <GoogleOAuthProvider clientId={ENV.google_client_id}>
          <GoogleLogin
            onSuccess={async ({ credential }) => {
              try {
                completeSignIn(await googleSignIn(credential!));
              } catch (error) {
                toast.error(
                  getErrorMessage(error, {
                    400: FAILED,
                    403: "এই অ্যাকাউন্টটি বন্ধ আছে।",
                  }),
                );
              }
            }}
            onError={() => toast.error(FAILED)}
            useOneTap
            theme="outline"
            size="large"
          />
        </GoogleOAuthProvider>
      </div>
    </div>
  );
};

export default GoogleSignIn;
