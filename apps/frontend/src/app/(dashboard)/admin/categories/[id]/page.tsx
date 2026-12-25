"use client";

import PageHeader from "@/components/partials/admin/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import {
  Tabs,
  TabsContent,
  TabsItem,
  TabsList,
  TabsTrigger,
} from "@/components/ui/Tabs";
import useAlert from "@/hooks/ui/useAlert";
import {
  deleteCategory,
  fetchCategory,
  updateCategory,
} from "@/services/admin-category.service";
import type {
  TCategory,
  TCategoryUpdatePayload,
} from "@/types/admin-category.type";
import type { ErrorResponse } from "@/types/response.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "react-toastify";
import CategoriesDataTableSection from "../_components/CategoriesDataTableSection";
import CategoryModal from "../_components/CategoryModal";
import CategoryInfoSection from "./_components/CategoryInfoSection";
import CategoryOverviewSection from "./_components/CategoryOverviewSection";

const CategoriesDetailsPage = () => {
  const queryClient = useQueryClient();
  const confirm = useAlert();

  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<TCategory>();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["category", id],
    queryFn: () => fetchCategory(id || ""),
    enabled: Boolean(id),
  });

  const openForm = (category?: TCategory) => {
    setEditing(category);
    setIsFormOpen(true);
  };

  const subcategory_update_mutation = useMutation({
    mutationFn: ({
      _id,
      payload,
    }: {
      _id: string;
      payload: TCategoryUpdatePayload;
    }) => updateCategory(_id, payload),
    onSuccess: (data) => {
      toast.success(data?.message || "Category updated successfully!");
      queryClient.invalidateQueries({ queryKey: ["category"] });
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(error.response?.data?.message || "Failed to update category");
      console.error("Update Category Error:", error);
    },
  });

  const subcategory_delete_mutation = useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: (data) => {
      toast.success(data?.message || "Subcategory deleted successfully!");
      queryClient.invalidateQueries({ queryKey: ["category"] });
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(error.response?.data?.message || "Failed to delete category");
      console.error("Delete Subcategory Error:", error);
    },
  });

  const onToggleFeatured = async (category: TCategory) => {
    const payload = { is_featured: !category.is_featured };
    subcategory_update_mutation.mutate({ _id: category._id, payload });
  };

  const onDelete = async (category: TCategory) => {
    const ok = await confirm({
      title: "Delete Category",
      message: "Are you sure you want to delete this category?",
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (ok) {
      subcategory_delete_mutation.mutate(category._id);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        name="Category"
        breadcrumbs={[
          { index: 0, name: "Categories", path: "/admin/categories" },
          { index: 1, name: data?.data?.name || "" },
        ]}
      />

      <Card>
        <CardContent>
          <CategoryInfoSection category={data?.data} />
        </CardContent>
      </Card>

      <Card>
        <Tabs value={"overview"}>
          <CardHeader className="pb-0">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="subcategories">Subcategories</TabsTrigger>
            </TabsList>
          </CardHeader>
          <CardContent>
            <TabsContent>
              <TabsItem value="overview">
                <CategoryOverviewSection category={data?.data || {}} />
              </TabsItem>
              <TabsItem value="subcategories">
                <CategoriesDataTableSection
                  data={data?.data?.children || []}
                  isLoading={isLoading}
                  isError={isError}
                  slot={
                    <Button variant="outline" onClick={() => openForm()}>
                      Add subcategory
                    </Button>
                  }
                  onEdit={openForm}
                  onDelete={onDelete}
                  onToggleFeatured={onToggleFeatured}
                />
              </TabsItem>
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>

      <CategoryModal
        isOpen={isFormOpen}
        setIsOpen={setIsFormOpen}
        category={editing}
        parent={id}
        sequence={(data?.data?.children?.length || 0) + 1}
      />
    </div>
  );
};

export default CategoriesDetailsPage;
