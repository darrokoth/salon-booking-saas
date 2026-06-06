import { DashboardLayout } from "@/components/layout";
import { useGetMyProfile, getGetMyProfileQueryKey, useListBusinessServices, getListBusinessServicesQueryKey, useCreateService, useUpdateService, useDeleteService } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function BusinessServices() {
  const { data: profile } = useGetMyProfile({ query: { queryKey: getGetMyProfileQueryKey() } });
  const businessId = profile?.businessId;
  const { data: services } = useListBusinessServices(businessId as number, { 
    query: { 
      enabled: !!businessId,
      queryKey: getListBusinessServicesQueryKey(businessId as number) 
    } 
  });

  const queryClient = useQueryClient();
  const createService = useCreateService();
  const updateService = useUpdateService();
  const deleteService = useDeleteService();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", description: "", price: 0, durationMinutes: 60 });
  const [editingId, setEditingId] = useState<number | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListBusinessServicesQueryKey(businessId as number) });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateService.mutate(
        { serviceId: editingId, data: formData },
        { onSuccess: () => { invalidate(); setIsAddOpen(false); setEditingId(null); } }
      );
    } else {
      createService.mutate(
        { data: formData },
        { onSuccess: () => { invalidate(); setIsAddOpen(false); } }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this service?")) {
      deleteService.mutate({ serviceId: id }, { onSuccess: () => invalidate() });
    }
  };

  const openEdit = (service: any) => {
    setFormData({ name: service.name, description: service.description || "", price: service.price, durationMinutes: service.durationMinutes });
    setEditingId(service.id);
    setIsAddOpen(true);
  };

  return (
    <DashboardLayout role="business_owner">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Services</h1>
            <p className="text-muted-foreground mt-1">Manage what your business offers.</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={(v) => { setIsAddOpen(v); if(!v) setEditingId(null); }}>
            <DialogTrigger asChild>
              <Button onClick={() => setFormData({ name: "", description: "", price: 0, durationMinutes: 60 })} data-testid="btn-add-service">
                <Plus className="w-4 h-4 mr-2" /> Add Service
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingId ? "Edit Service" : "Add Service"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Service Name</Label>
                  <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required data-testid="input-service-name" />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Price (KES)</Label>
                    <Input type="number" min="0" value={formData.price} onChange={e => setFormData({...formData, price: Number(e.target.value)})} required data-testid="input-service-price" />
                  </div>
                  <div className="space-y-2">
                    <Label>Duration (Minutes)</Label>
                    <Input type="number" min="1" value={formData.durationMinutes} onChange={e => setFormData({...formData, durationMinutes: Number(e.target.value)})} required data-testid="input-service-duration" />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={createService.isPending || updateService.isPending} data-testid="btn-save-service">Save Service</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services?.map((service) => (
            <Card key={service.id} className="flex flex-col">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{service.name}</CardTitle>
                    <CardDescription className="mt-1 line-clamp-2">{service.description}</CardDescription>
                  </div>
                  <div className="text-lg font-bold text-primary">KES {service.price}</div>
                </div>
              </CardHeader>
              <CardContent className="mt-auto pt-4 border-t flex items-center justify-between">
                <div className="text-sm text-muted-foreground">{service.durationMinutes} mins</div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(service)} data-testid={`btn-edit-service-${service.id}`}>
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(service.id)} data-testid={`btn-delete-service-${service.id}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {services?.length === 0 && (
            <div className="col-span-full py-12 text-center border-2 border-dashed rounded-xl text-muted-foreground">
              No services added yet. Click "Add Service" to get started.
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
