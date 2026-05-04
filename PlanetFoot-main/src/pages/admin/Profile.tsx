import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { fetchWithAuth } from "@/lib/api";

export default function AdminProfile() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Load current admin data from localStorage
    const adminDataStr = localStorage.getItem("adminData");
    if (adminDataStr) {
      try {
        const adminData = JSON.parse(adminDataStr);
        setFullName(adminData.fullName || "");
        setEmail(adminData.email || "");
        setPhone(adminData.phone || "");
      } catch (e) {
        console.error("Could not parse adminData");
      }
    }
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload: any = { fullName, email, phone };
      if (password) {
        payload.password = password;
      }

      const updatedData = await fetchWithAuth("/auth/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      // Update localStorage with new info
      localStorage.setItem("adminData", JSON.stringify(updatedData));
      // Update token if it's new
      if (updatedData.token) {
        localStorage.setItem("adminToken", updatedData.token);
      }

      toast.success("Profil mis à jour avec succès");
      setPassword(""); // Clear password field after success
      
      // Trigger a custom event to update the layout header name if needed
      window.dispatchEvent(new Event("storage"));
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de la mise à jour");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tight">Mon Profil</h1>
      <Card>
        <CardHeader>
          <CardTitle>Informations Personnelles</CardTitle>
          <CardDescription>Mettez à jour vos informations de connexion et votre mot de passe.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Nom Complet</Label>
              <Input 
                id="fullName" 
                value={fullName} 
                onChange={(e) => setFullName(e.target.value)} 
                required 
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                id="email" 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="phone">Téléphone</Label>
              <Input 
                id="phone" 
                value={phone} 
                onChange={(e) => setPhone(e.target.value)} 
              />
            </div>

            <div className="space-y-2 border-t pt-4 mt-4">
              <Label htmlFor="password">Nouveau Mot de passe (optionnel)</Label>
              <Input 
                id="password" 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                placeholder="Laissez vide pour conserver le mot de passe actuel"
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Enregistrement..." : "Enregistrer les modifications"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
