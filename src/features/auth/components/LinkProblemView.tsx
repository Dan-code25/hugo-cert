import { Button } from "@/components/ui/Button";
import { AuthCard } from "@/features/auth/components/SignInForm";
import type { LinkProblemViewProps } from "@/features/auth/types/auth-views.types";

export function LinkProblemView(props: LinkProblemViewProps) {
  const { flow, message, onBackToSignIn } = props;
  const recovery = flow === "recovery";
  const description = message ?? "This link is invalid or has expired.";
  return (
    <AuthCard title="Link problem" description={description}>
      {recovery && (
        <Button onClick={props.onRequestRecovery}>
          Request a new recovery email
        </Button>
      )}
      {!recovery && <p>Get a replacement invitation from the maintainer.</p>}
      <Button variant="secondary" onClick={onBackToSignIn}>
        Back to sign in
      </Button>
    </AuthCard>
  );
}
