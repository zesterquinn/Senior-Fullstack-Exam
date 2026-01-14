import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useNavigate, useParams } from "react-router";
import { useRequireAuth } from "~/lib/auth";

import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "~/components/ui/form";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Slider } from "~/components/ui/slider";
import fetchApi from "~/services/api";
import EditLoading from "./_components/edit-loading";
import EditError from "./_components/edit-error";
import EditNotFound from "./_components/edit-not-found";
import type { AssistantResponse } from "~/types/assistant";

const assistantSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(100, "Name cannot exceed 100 characters"),
  description: z
    .string()
    .max(500, "Description cannot exceed 500 characters")
    .optional(),
  model: z.enum(
    ["gpt-3.5-turbo", "gpt-4o", "gpt-4o-mini"],
    {
      message: "Please select a model",
    }
  ),
  temperature: z
    .number()
    .min(0, "Temperature must be between 0 and 2")
    .max(2, "Temperature must be between 0 and 2"),
  systemPrompt: z
    .string()
    .max(2000, "System prompt cannot exceed 2000 characters")
    .optional(),
});

type AssistantFormValues = z.infer<typeof assistantSchema>;

const EditAssistant = () => {
  useRequireAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery<AssistantResponse>({
    queryKey: ["assistant", id],
    queryFn: async () => {
      if (!id) throw new Error("Assistant ID is required");
      return await fetchApi(`/assistants/${id}`);
    },
    enabled: !!id,
  });

  const form = useForm<AssistantFormValues>({
    resolver: zodResolver(assistantSchema),
    defaultValues: {
      name: "",
      description: "",
      model: "gpt-3.5-turbo",
      temperature: 0.7,
      systemPrompt: "",
    },
    values: data?.assistant
      ? {
        name: data.assistant.name,
        description: data.assistant.description || "",
        model: data.assistant.model,
        temperature: data.assistant.temperature,
        systemPrompt: data.assistant.systemPrompt || "",
      }
      : undefined,
  });

  const updateMutation = useMutation({
    mutationFn: async (formData: AssistantFormValues) => {
      if (!id) throw new Error("Assistant ID is required");
      return await fetchApi(`/assistants/${id}`, {
        method: "PUT",
        data: {
          name: formData.name,
          description: formData.description || undefined,
          model: formData.model,
          temperature: formData.temperature,
          systemPrompt: formData.systemPrompt || undefined,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assistants"] });
      queryClient.invalidateQueries({ queryKey: ["assistant", id] });
      navigate("/assistant-management");
    },
    onError: (error: Error) => {
      form.setError("root", {
        message: error.message || "An error occurred while updating the assistant",
      });
    },
  });

  const onSubmit = (values: AssistantFormValues) => {
    updateMutation.mutate(values);
  };

  if (isLoading) {
    return <EditLoading />
  }

  if (error) {
    return <EditError error={error} />
  }

  if (!data?.assistant) {
    return <EditNotFound />
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Edit Assistant</CardTitle>
          <CardDescription>
            Update your AI assistant configuration
          </CardDescription>
        </CardHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="My Assistant" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="A brief description of your assistant..."
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Optional description of what this assistant does
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="model"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Model *</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select a model" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo</SelectItem>
                        <SelectItem value="gpt-4o">GPT-4o</SelectItem>
                        <SelectItem value="gpt-4o-mini">GPT-4o Mini</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="temperature"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Temperature: {field.value}</FormLabel>
                    <FormControl>
                      <div className="space-y-2">
                        <Slider
                          min={0}
                          max={2}
                          step={0.1}
                          value={[field.value]}
                          onValueChange={(value) => field.onChange(value[0])}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>0 (Focused)</span>
                          <span>1 (Balanced)</span>
                          <span>2 (Creative)</span>
                        </div>
                      </div>
                    </FormControl>
                    <FormDescription>
                      Controls randomness. Lower values make output more focused
                      and deterministic.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="systemPrompt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>System Prompt</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="You are a helpful assistant..."
                        rows={6}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Optional system prompt to define the assistant's behavior
                      and personality
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {form.formState.errors.root && (
                <div className="text-sm text-destructive">
                  {form.formState.errors.root.message}
                </div>
              )}
            </CardContent>
            <CardFooter className="flex gap-4 mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/assistant-management")}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1"
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? "Updating..." : "Update Assistant"}
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
};

export default EditAssistant;

