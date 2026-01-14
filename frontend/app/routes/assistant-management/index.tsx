import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { Trash2, Pencil } from "lucide-react";
import { useRequireAuth } from "~/lib/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";

import fetchApi from "~/services/api";
import TableLoading from "./_components/table-loading";
import TableError from "./_components/table-error";
import AlertDeleteDialog from "./_components/alert-delete";
import type { AssistantsResponse, Assistant } from "~/types/assistant";

const AssistantManagement = () => {
  useRequireAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery<AssistantsResponse>({
    queryKey: ["assistants"],
    queryFn: async () => {
      return await fetchApi("/assistants");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (assistantId: string) => {
      return await fetchApi(`/assistants/${assistantId}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assistants"] });
      setDeleteError(null);
    },
    onError: (error: Error) => {
      setDeleteError(error.message || "Failed to delete assistant");
    },
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (isLoading) {
    return <TableLoading />
  }

  if (error) {
    return <TableError error={error} />
  }

  const assistants = data?.assistants || [];

  return (
    <div className="container mx-auto py-8 px-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Assistant Management</CardTitle>
              <CardDescription>
                Manage your AI assistants and their configurations
              </CardDescription>
            </div>
            <Button onClick={() => navigate("/assistant-management/create")}>
              Create Assistant
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {assistants.length === 0 ? (
            <div className="text-center py-8 space-y-4">
              <p className="text-muted-foreground">
                No assistants found. Create your first assistant to get started.
              </p>
              <Button onClick={() => navigate("/assistant-management/create")}>
                Create Assistant
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {deleteError && (
                <Alert variant="destructive">
                  <AlertDescription>{deleteError}</AlertDescription>
                </Alert>
              )}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>Temperature</TableHead>
                    <TableHead>Created At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assistants.map((assistant: Assistant) => (
                    <TableRow key={assistant._id}>
                      <TableCell className="font-medium">
                        {assistant.name}
                      </TableCell>
                      <TableCell className="max-w-md truncate">
                        {assistant.description || (
                          <span className="text-muted-foreground">
                            No description
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center rounded-md bg-muted px-2 py-1 text-xs font-medium">
                          {assistant.model}
                        </span>
                      </TableCell>
                      <TableCell>{assistant.temperature}</TableCell>
                      <TableCell>{formatDate(assistant.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              navigate(`/assistant-management/${assistant._id}/edit`)
                            }
                          >
                            <Pencil className="h-4 w-4 mr-1" />
                            Edit
                          </Button>
                          <AlertDeleteDialog assistant={assistant} deleteMutation={deleteMutation} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AssistantManagement;