import { useNavigate } from "react-router";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";

const EditError = ({ error }: { error: Error }) => {
  const navigate = useNavigate();
  return (
    <div className="container mx-auto py-8 px-4 max-w-2xl">
      <Alert variant="destructive">
        <AlertDescription>
          {error instanceof Error
            ? error.message
            : "Failed to load assistant. Please try again later."}
        </AlertDescription>
      </Alert>
      <div className="mt-4">
        <Button variant="outline" onClick={() => navigate("/assistant-management")}>
          Back to Assistants
        </Button>
      </div>
    </div>
  );
};

export default EditError;