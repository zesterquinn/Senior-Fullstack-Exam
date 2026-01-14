import { useNavigate } from "react-router";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";

const EditNotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="container mx-auto py-8 px-4 max-w-2xl">
      <Alert variant="destructive">
        <AlertDescription>Assistant not found</AlertDescription>
      </Alert>
      <div className="mt-4">
        <Button variant="outline" onClick={() => navigate("/assistant-management")}>
          Back to Assistants
        </Button>
      </div>
    </div>
  );
};

export default EditNotFound;