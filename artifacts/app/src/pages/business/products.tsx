import { DashboardLayout } from "@/components/layout";
import { useGetMyProfile, getGetMyProfileQueryKey, useListBusinessProducts, getListBusinessProductsQueryKey, useCreateProduct, useUpdateProduct, useDeleteProduct, useToggleProductStock } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Edit2, Trash2, Box } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

export default function BusinessProducts() {
  const { data: profile } = useGetMyProfile({ query: { queryKey: getGetMyProfileQueryKey() } });
  const businessId = profile?.businessId;
  const { data: products } = useListBusinessProducts(businessId as number, { 
    query: { 
      enabled: !!businessId,
      queryKey: getListBusinessProductsQueryKey(businessId as number) 
    } 
  });

  const queryClient = useQueryClient();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const toggleStock = useToggleProductStock();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", description: "", price: 0, imageUrl: "" });
  const [editingId, setEditingId] = useState<number | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListBusinessProductsQueryKey(businessId as number) });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateProduct.mutate(
        { productId: editingId, data: formData },
        { onSuccess: () => { invalidate(); setIsAddOpen(false); setEditingId(null); } }
      );
    } else {
      createProduct.mutate(
        { data: formData },
        { onSuccess: () => { invalidate(); setIsAddOpen(false); } }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this product?")) {
      deleteProduct.mutate({ productId: id }, { onSuccess: () => invalidate() });
    }
  };

  const handleToggleStock = (id: number, currentInStock: boolean) => {
    toggleStock.mutate({ productId: id, data: { inStock: !currentInStock } }, { onSuccess: () => invalidate() });
  };

  const openEdit = (product: any) => {
    setFormData({ name: product.name, description: product.description || "", price: product.price, imageUrl: product.imageUrl || "" });
    setEditingId(product.id);
    setIsAddOpen(true);
  };

  return (
    <DashboardLayout role="business_owner">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Products</h1>
            <p className="text-muted-foreground mt-1">Manage your retail inventory.</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={(v) => { setIsAddOpen(v); if(!v) setEditingId(null); }}>
            <DialogTrigger asChild>
              <Button onClick={() => setFormData({ name: "", description: "", price: 0, imageUrl: "" })} data-testid="btn-add-product">
                <Plus className="w-4 h-4 mr-2" /> Add Product
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingId ? "Edit Product" : "Add Product"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Product Name</Label>
                  <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required data-testid="input-product-name" />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Price (KES)</Label>
                    <Input type="number" min="0" value={formData.price} onChange={e => setFormData({...formData, price: Number(e.target.value)})} required data-testid="input-product-price" />
                  </div>
                  <div className="space-y-2">
                    <Label>Image URL (Optional)</Label>
                    <Input value={formData.imageUrl} onChange={e => setFormData({...formData, imageUrl: e.target.value})} />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={createProduct.isPending || updateProduct.isPending} data-testid="btn-save-product">Save Product</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {products?.map((product) => (
            <Card key={product.id} className="flex flex-col overflow-hidden">
              {product.imageUrl ? (
                <div className="h-48 w-full bg-muted">
                  <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="h-48 w-full bg-muted flex items-center justify-center text-muted-foreground/30">
                  <Box className="w-16 h-16" />
                </div>
              )}
              <CardHeader className="p-4">
                <div className="flex justify-between items-start gap-2">
                  <CardTitle className="text-lg line-clamp-1">{product.name}</CardTitle>
                  <div className="text-sm font-bold text-primary whitespace-nowrap">KES {product.price}</div>
                </div>
                <CardDescription className="line-clamp-2 text-xs">{product.description}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto p-4 pt-0 border-t flex items-center justify-between bg-muted/10">
                <div className="flex items-center gap-2">
                  <Switch 
                    checked={product.inStock} 
                    onCheckedChange={() => handleToggleStock(product.id, product.inStock)}
                    data-testid={`switch-stock-${product.id}`}
                  />
                  <span className="text-xs font-medium">{product.inStock ? "In Stock" : "Out of Stock"}</span>
                </div>
                <div className="flex gap-1 -mr-2">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(product)} data-testid={`btn-edit-product-${product.id}`}>
                    <Edit2 className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(product.id)} data-testid={`btn-delete-product-${product.id}`}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {products?.length === 0 && (
            <div className="col-span-full py-12 text-center border-2 border-dashed rounded-xl text-muted-foreground">
              No products added yet.
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
