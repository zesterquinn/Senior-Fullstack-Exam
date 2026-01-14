import { Alert, AlertDescription } from "~/components/ui/alert";

const TableError = ({ error }: { error: Error }) => {
  return (
    <div className="container mx-auto py-8 px-4">
      <Alert variant="destructive">
        <AlertDescription>
          {error instanceof Error
            ? error.message
            : "Failed to load assistants. Please try again later."}
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default TableError;