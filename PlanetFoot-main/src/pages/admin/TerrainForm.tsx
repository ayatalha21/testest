import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft } from "lucide-react";
import { fetchWithAuth } from "@/lib/api";
import { toast } from "sonner";

interface SportCategory {
  _id: string;
  label: string;
  code: string;
}

export default function TerrainForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [internalName, setInternalName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState<SportCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        setFetching(true);
        // Fetch categories for the dropdown
        const cats = await fetchWithAuth("/sport-categories");
        setCategories(cats);

        if (isEdit) {
          const data = await fetchWithAuth(`/terrains/${id}`);
          setInternalName(data.internalName || "");
          // If categoryId is populated, it's an object, otherwise a string
          const catId = typeof data.categoryId === 'object' ? data.categoryId?._id : data.categoryId;
          setCategoryId(catId || "");
        } else if (cats.length > 0) {
          setCategoryId(cats[0]._id || ""); // Default to first category
        }
      } catch (err: any) {
        toast.error("Erreur de chargement: " + err.message);
        navigate("/admin/terrains");
      } finally {
        setFetching(false);
      }
    };
    loadData();
  }, [id, isEdit, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) {
      toast.error("Veuillez sélectionner une catégorie");
      return;
    }

    try {
      setLoading(true);
      const url = isEdit ? `/terrains/${id}` : "/terrains";
      const method = isEdit ? "PUT" : "POST";

      await fetchWithAuth(url, {
        method,
        body: JSON.stringify({ internalName, categoryId }),
      });

      toast.success(isEdit ? "Terrain modifié" : "Terrain créé");
      navigate("/admin/terrains");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="flex items-center justify-center h-[400px] animate-pulse text-muted-foreground">Chargement...</div>;

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold tracking-tight">{isEdit ? "Modifier terrain" : "Nouveau terrain"}</h1>
        <Button variant="outline" size="sm" asChild className="w-fit gap-2 h-9 border-border bg-background">
          <Link to="/admin/terrains">
            <ArrowLeft className="w-4 h-4" /> Retour
          </Link>
        </Button>
      </div>

      <Card className="bg-[#0a0a0a] border-border/40 shadow-2xl">
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="internalName" className="text-muted-foreground">Nom du terrain</Label>
              <Input 
                id="internalName"
                value={internalName}
                onChange={(e) => setInternalName(e.target.value)}
                placeholder="Ex: Terrain 6v6 - A"
                className="h-11 bg-muted/5 border-border/40 focus:ring-green-500/20"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category" className="text-muted-foreground">Catégorie</Label>
              <Select value={categoryId} onValueChange={setCategoryId} required>
                <SelectTrigger className="h-11 bg-muted/5 border-border/40">
                  <SelectValue placeholder="Choisir une catégorie" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat._id} value={cat._id}>{cat.label}</SelectItem>
                  ))}
                  {categories.length === 0 && (
                    <div className="p-2 text-xs text-muted-foreground">Aucune catégorie disponible</div>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button 
                type="submit" 
                className="bg-green-600 hover:bg-green-700 text-white font-bold px-6 h-10"
                disabled={loading}
              >
                {loading ? "Enregistrement..." : (isEdit ? "Modifier le terrain" : "Créer le terrain")}
              </Button>
              <Button 
                type="button" 
                variant="ghost" 
                asChild
                className="h-10 px-6 font-bold text-muted-foreground hover:text-foreground"
              >
                <Link to="/admin/terrains">Annuler</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
