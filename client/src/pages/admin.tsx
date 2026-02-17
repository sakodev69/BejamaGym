import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import * as api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { motion, AnimatePresence } from "framer-motion";
import { format, formatDistanceToNow } from "date-fns";
import {
  Search, UserPlus, Users, Activity, ShieldAlert, CheckCircle2, Clock,
  Megaphone, Plus, Trash2, Pin, ChevronLeft, ChevronRight, Snowflake,
  Sun, Tag, Save, X, CalendarDays, AlertTriangle,
  History, CreditCard, Phone, Mail, MapPin, Heart, FileText,
  Layers, ArrowLeft, Edit2, Minus, Camera, User, RefreshCw
} from "lucide-react";

type FilterType = "All" | "Active" | "Expired" | "Expiring Soon" | "Frozen";
type SortType = "daysRemaining" | "joinDate" | "name";

const AVATAR_GRADIENTS = [
  "from-purple-500 to-indigo-600",
  "from-blue-500 to-cyan-600",
  "from-teal-500 to-emerald-600",
  "from-orange-500 to-amber-600",
  "from-pink-500 to-rose-600",
];

function getGradientForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

function getInitials(name: string): string {
  return name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

function MemberAvatar({ member, size = 48 }: { member: api.Member; size?: number }) {
  const isExpiring = member.daysRemaining > 0 && member.daysRemaining <= 5;
  const sizeClass = size === 80 ? "w-20 h-20 text-xl" : "w-12 h-12 text-sm";
  const ringClass = isExpiring ? "avatar-ring-expiring" : "";

  if (member.profilePicture) {
    return (
      <div className={`${sizeClass} rounded-full overflow-hidden shrink-0 ${ringClass}`}>
        <img src={member.profilePicture} alt={member.fullName} className="w-full h-full object-cover" />
      </div>
    );
  }

  const gradient = getGradientForName(member.fullName);
  return (
    <div className={`${sizeClass} rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-bold shrink-0 ${ringClass}`}>
      {getInitials(member.fullName)}
    </div>
  );
}

function StatusDot({ member }: { member: api.Member }) {
  const color = member.isFrozen
    ? "bg-blue-500"
    : member.status === "Active"
    ? "bg-green-500"
    : member.status === "Expired"
    ? "bg-red-500"
    : "bg-amber-500";

  return <span className={`inline-block w-2.5 h-2.5 rounded-full ${color} status-dot-pulse`} />;
}

export default function AdminDashboard() {
  const { toast } = useToast();
  const { user } = useAuth();

  const [members, setMembers] = useState<api.Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [todayCheckIns, setTodayCheckIns] = useState<{ count: number }>({ count: 0 });
  const [announcements, setAnnouncements] = useState<api.Announcement[]>([]);
  const [activityLogs, setActivityLogs] = useState<api.ActivityLog[]>([]);

  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("All");
  const [sort, setSort] = useState<SortType>("name");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const [selectedMember, setSelectedMember] = useState<api.Member | null>(null);
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [editForm, setEditForm] = useState<Record<string, any>>({});
  const [dayAmount, setDayAmount] = useState("7");
  const [memberLogs, setMemberLogs] = useState<api.ActivityLog[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDays, setBulkDays] = useState("7");

  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [newMember, setNewMember] = useState({
    fullName: "", username: "", password: "", phone: "", email: "",
    address: "", dateOfBirth: "", emergencyContact: "", notes: "",
    membershipType: "Monthly", daysRemaining: "30", profilePicture: ""
  });

  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
  const [newAnnouncement, setNewAnnouncement] = useState({ title: "", content: "", isPinned: false });
  const [logFilterMember, setLogFilterMember] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadMembers = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await api.getAllMembers();
      setMembers(data);
      if (selectedMember) {
        const updated = data.find(m => m.id === selectedMember.id);
        if (updated) setSelectedMember(updated);
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to load members" });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadMembers();
    api.getTodayCheckIns().then(d => setTodayCheckIns(d)).catch(() => {});
    api.getAnnouncements().then(d => setAnnouncements(d)).catch(() => {});
    api.getActivityLogs().then(d => setActivityLogs(d)).catch(() => {});
  }, [loadMembers]);

  const activeMembers = useMemo(() => members.filter(m => m.status === "Active").length, [members]);
  const expiredMembers = useMemo(() => members.filter(m => m.status === "Expired").length, [members]);
  const expiringSoon = useMemo(() => members.filter(m => m.daysRemaining > 0 && m.daysRemaining <= 5), [members]);

  const filteredMembers = useMemo(() => {
    let result = members.filter(m => {
      const q = search.toLowerCase();
      if (q && !(
        m.fullName.toLowerCase().includes(q) ||
        m.username.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        (m.phone && m.phone.toLowerCase().includes(q)) ||
        (m.email && m.email.toLowerCase().includes(q))
      )) return false;

      if (filter === "Active") return m.status === "Active";
      if (filter === "Expired") return m.status === "Expired";
      if (filter === "Expiring Soon") return m.daysRemaining > 0 && m.daysRemaining <= 5;
      if (filter === "Frozen") return m.isFrozen;
      return true;
    });

    result.sort((a, b) => {
      if (sort === "daysRemaining") return (a.daysRemaining || 0) - (b.daysRemaining || 0);
      if (sort === "joinDate") return (a.joinDate || "").localeCompare(b.joinDate || "");
      return a.fullName.localeCompare(b.fullName);
    });

    return result;
  }, [members, search, filter, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / ITEMS_PER_PAGE));
  const paginatedMembers = filteredMembers.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => { setCurrentPage(1); }, [search, filter, sort]);

  const openMemberDetail = async (member: api.Member) => {
    setSelectedMember(member);
    setEditingPersonal(false);
    setEditingNotes(false);
    setEditForm({
      fullName: member.fullName || "",
      phone: member.phone || "",
      email: member.email || "",
      address: member.address || "",
      dateOfBirth: member.dateOfBirth || "",
      emergencyContact: member.emergencyContact || "",
      notes: member.notes || "",
      membershipType: member.membershipType || "Monthly",
      tag: member.tag || "",
    });
    setDayAmount("7");
    try {
      const logs = await api.getActivityLogs(member.id);
      setMemberLogs(logs);
    } catch { setMemberLogs([]); }
  };

  const goBackToList = () => {
    setSelectedMember(null);
    setEditingPersonal(false);
    setEditingNotes(false);
  };

  const handleSavePersonal = async () => {
    if (!selectedMember) return;
    setIsSaving(true);
    try {
      const { notes, ...personalFields } = editForm;
      await api.updateMember(selectedMember.id, personalFields);
      await loadMembers();
      setEditingPersonal(false);
      toast({ title: "Saved", description: "Personal info updated." });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save changes." });
    } finally { setIsSaving(false); }
  };

  const handleSaveNotes = async () => {
    if (!selectedMember) return;
    setIsSaving(true);
    try {
      await api.updateMember(selectedMember.id, { notes: editForm.notes } as any);
      await loadMembers();
      setEditingNotes(false);
      toast({ title: "Saved", description: "Notes updated." });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save notes." });
    } finally { setIsSaving(false); }
  };

  const handleAddDays = async (days: number) => {
    if (!selectedMember || !days || days <= 0) return;
    try {
      await api.addDaysToMember(selectedMember.id, days, user?.id);
      await loadMembers();
      toast({ title: "Days Added", description: `Added ${days} days.` });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to add days." });
    }
  };

  const handleSubtractDays = async (days: number) => {
    if (!selectedMember || !days || days <= 0) return;
    try {
      await api.subtractDaysFromMember(selectedMember.id, days, user?.id);
      await loadMembers();
      toast({ title: "Days Subtracted", description: `Subtracted ${days} days.` });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to subtract days." });
    }
  };

  const handleFreeze = async (member: api.Member) => {
    try {
      if (member.isFrozen) {
        await api.unfreezeMember(member.id, user?.id);
        toast({ title: "Unfrozen", description: `${member.fullName}'s membership is active again.` });
      } else {
        await api.freezeMember(member.id, user?.id);
        toast({ title: "Frozen", description: `${member.fullName}'s membership is frozen.` });
      }
      await loadMembers();
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to update freeze status." });
    }
  };

  const handleCheckIn = async (member: api.Member) => {
    if ((member.daysRemaining || 0) <= 0) {
      toast({ variant: "destructive", title: "Cannot Check In", description: "Membership has expired." });
      return;
    }
    try {
      await api.adminCheckIn(member.id, user?.id || "");
      const d = await api.getTodayCheckIns();
      setTodayCheckIns(d);
      toast({ title: "Checked In", description: `${member.fullName} checked in.` });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Check-In Failed", description: error.message || "Could not check in." });
    }
  };

  const handleDeleteMember = async () => {
    if (!selectedMember) return;
    try {
      await api.deleteMember(selectedMember.id);
      setDeleteDialogOpen(false);
      goBackToList();
      await loadMembers();
      toast({ title: "Deleted", description: `${selectedMember.fullName} removed.` });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to delete member." });
    }
  };

  const handleRenew = async (member: api.Member) => {
    try {
      await api.addDaysToMember(member.id, 30, user?.id);
      await loadMembers();
      toast({ title: "Renewed", description: `${member.fullName} renewed for 30 days.` });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to renew." });
    }
  };

  const handleProfilePictureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setNewMember(prev => ({ ...prev, profilePicture: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMember.fullName || !newMember.username || !newMember.password) {
      toast({ variant: "destructive", title: "Missing Fields", description: "Full name, username, and password are required." });
      return;
    }
    try {
      const memberData: any = {
        fullName: newMember.fullName,
        username: newMember.username,
        password: newMember.password,
        membershipType: newMember.membershipType,
        daysRemaining: parseInt(newMember.daysRemaining) || 30,
      };
      if (newMember.phone) memberData.phone = newMember.phone;
      if (newMember.email) memberData.email = newMember.email;
      if (newMember.address) memberData.address = newMember.address;
      if (newMember.dateOfBirth) memberData.dateOfBirth = newMember.dateOfBirth;
      if (newMember.emergencyContact) memberData.emergencyContact = newMember.emergencyContact;
      if (newMember.notes) memberData.notes = newMember.notes;
      if (newMember.profilePicture) memberData.profilePicture = newMember.profilePicture;

      await api.createMember(memberData);
      await loadMembers();
      setIsAddMemberOpen(false);
      setNewMember({ fullName: "", username: "", password: "", phone: "", email: "", address: "", dateOfBirth: "", emergencyContact: "", notes: "", membershipType: "Monthly", daysRemaining: "30", profilePicture: "" });
      toast({ title: "Member Created", description: `${newMember.fullName} has been added.` });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message || "Could not create member." });
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnouncement.title || !newAnnouncement.content) {
      toast({ variant: "destructive", title: "Missing Fields", description: "Title and content are required." });
      return;
    }
    try {
      await api.createAnnouncement(user?.id || "", newAnnouncement.title, newAnnouncement.content, newAnnouncement.isPinned);
      const data = await api.getAnnouncements();
      setAnnouncements(data);
      setIsAnnouncementOpen(false);
      setNewAnnouncement({ title: "", content: "", isPinned: false });
      toast({ title: "Posted", description: "Announcement published." });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Could not post announcement." });
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!window.confirm("Delete this announcement?")) return;
    try {
      await api.deleteAnnouncement(id);
      setAnnouncements(prev => prev.filter(a => a.id !== id));
      toast({ title: "Deleted", description: "Announcement removed." });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Could not delete announcement." });
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === paginatedMembers.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginatedMembers.map(m => m.id)));
    }
  };

  const handleBulkAddDays = async () => {
    const days = parseInt(bulkDays);
    if (!days || days <= 0 || selectedIds.size === 0) return;
    try {
      await Promise.all(Array.from(selectedIds).map(id => api.addDaysToMember(id, days, user?.id)));
      await loadMembers();
      setSelectedIds(new Set());
      toast({ title: "Bulk Update", description: `Added ${days} days to ${selectedIds.size} members.` });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Bulk action failed." });
    }
  };

  const handleBulkFreeze = async () => {
    if (selectedIds.size === 0) return;
    try {
      await Promise.all(Array.from(selectedIds).map(id => api.freezeMember(id, user?.id)));
      await loadMembers();
      setSelectedIds(new Set());
      toast({ title: "Bulk Freeze", description: `Froze ${selectedIds.size} members.` });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Bulk freeze failed." });
    }
  };

  const handleBulkTag = async (tag: string) => {
    if (selectedIds.size === 0) return;
    try {
      await Promise.all(Array.from(selectedIds).map(id => api.updateMember(id, { tag } as any)));
      await loadMembers();
      setSelectedIds(new Set());
      toast({ title: "Tagged", description: `Tagged ${selectedIds.size} members as ${tag}.` });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Bulk tag failed." });
    }
  };

  const getStatusBadge = (member: api.Member) => {
    if (member.isFrozen) return <Badge data-testid={`badge-status-${member.id}`} className="bg-blue-100 text-blue-700 border-blue-200">Frozen</Badge>;
    switch (member.status) {
      case "Active": return <Badge data-testid={`badge-status-${member.id}`} className="bg-green-100 text-green-700 border-green-200">Active</Badge>;
      case "Expired": return <Badge data-testid={`badge-status-${member.id}`} className="bg-red-100 text-red-700 border-red-200">Expired</Badge>;
      case "Expiring Soon": return <Badge data-testid={`badge-status-${member.id}`} className="bg-amber-100 text-amber-700 border-amber-200">Expiring Soon</Badge>;
      default: return <Badge data-testid={`badge-status-${member.id}`} variant="secondary">{member.status}</Badge>;
    }
  };

  const getTagBadge = (tag: string | null | undefined) => {
    if (!tag) return null;
    const colors: Record<string, string> = {
      VIP: "bg-purple-100 text-purple-700 border-purple-200",
      "At Risk": "bg-orange-100 text-orange-700 border-orange-200",
      New: "bg-teal-100 text-teal-700 border-teal-200",
    };
    return <Badge className={colors[tag] || "bg-gray-100 text-gray-700"}>{tag}</Badge>;
  };

  const filteredLogs = useMemo(() => {
    if (!logFilterMember) return activityLogs;
    const q = logFilterMember.toLowerCase();
    return activityLogs.filter(l => l.memberId.toLowerCase().includes(q) || l.action.toLowerCase().includes(q));
  }, [activityLogs, logFilterMember]);

  if (isLoading) {
    return (
      <div className="space-y-6 p-4 md:p-6" data-testid="admin-loading">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-12 rounded-lg" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  // ============ MEMBER DETAIL VIEW ============
  if (selectedMember) {
    const member = selectedMember;
    const checkInCount = memberLogs.filter(l => l.action === "check_in" || l.action === "admin_check_in").length;

    return (
      <AnimatePresence mode="wait">
        <motion.div
          key="detail"
          initial={{ x: 100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 100, opacity: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="min-h-screen bg-gray-50/50"
          data-testid="member-detail-view"
        >
          <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-4">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm">
              <Button
                data-testid="button-back-to-members"
                variant="ghost"
                size="sm"
                onClick={goBackToList}
                className="gap-1 -ml-2"
              >
                <ArrowLeft className="h-4 w-4" /> Members
              </Button>
              <span className="text-muted-foreground">→</span>
              <span className="font-medium truncate">{member.fullName}</span>
            </div>

            {/* Header */}
            <Card className="bg-white shadow-sm border">
              <CardContent className="p-4 md:p-6">
                <div className="flex items-center gap-4">
                  <MemberAvatar member={member} size={80} />
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl md:text-2xl font-bold truncate" data-testid="text-member-name">{member.fullName}</h1>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      {getStatusBadge(member)}
                      {getTagBadge(member.tag)}
                    </div>
                    {member.joinDate && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Member since {(() => { try { return format(new Date(member.joinDate), "MMM d, yyyy"); } catch { return member.joinDate; } })()}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Personal Info */}
            <Card className="bg-white shadow-sm border">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" /> Personal Info
                  </CardTitle>
                  {!editingPersonal ? (
                    <Button data-testid="button-edit-personal" variant="ghost" size="sm" onClick={() => setEditingPersonal(true)} className="gap-1">
                      <Edit2 className="h-3.5 w-3.5" /> Edit
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button data-testid="button-save-personal" size="sm" onClick={handleSavePersonal} disabled={isSaving} className="gap-1">
                        <Save className="h-3.5 w-3.5" /> {isSaving ? "Saving..." : "Save"}
                      </Button>
                      <Button data-testid="button-cancel-personal" variant="ghost" size="sm" onClick={() => setEditingPersonal(false)}>
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Full Name</Label>
                    {editingPersonal ? (
                      <Input data-testid="input-edit-name" value={editForm.fullName || ""} onChange={e => setEditForm({ ...editForm, fullName: e.target.value })} className="mt-1" />
                    ) : (
                      <p className="text-sm font-medium">{member.fullName}</p>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" /> Phone</Label>
                    {editingPersonal ? (
                      <Input data-testid="input-edit-phone" value={editForm.phone || ""} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} className="mt-1" />
                    ) : (
                      <p className="text-sm">{member.phone || "—"}</p>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3" /> Email</Label>
                    {editingPersonal ? (
                      <Input data-testid="input-edit-email" value={editForm.email || ""} onChange={e => setEditForm({ ...editForm, email: e.target.value })} className="mt-1" />
                    ) : (
                      <p className="text-sm">{member.email || "—"}</p>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" /> Address</Label>
                    {editingPersonal ? (
                      <Input data-testid="input-edit-address" value={editForm.address || ""} onChange={e => setEditForm({ ...editForm, address: e.target.value })} className="mt-1" />
                    ) : (
                      <p className="text-sm">{member.address || "—"}</p>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground flex items-center gap-1"><CalendarDays className="h-3 w-3" /> Date of Birth</Label>
                    {editingPersonal ? (
                      <Input data-testid="input-edit-dob" type="date" value={editForm.dateOfBirth || ""} onChange={e => setEditForm({ ...editForm, dateOfBirth: e.target.value })} className="mt-1" />
                    ) : (
                      <p className="text-sm">{member.dateOfBirth || "—"}</p>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground flex items-center gap-1"><Heart className="h-3 w-3" /> Emergency Contact</Label>
                    {editingPersonal ? (
                      <Input data-testid="input-edit-emergency" value={editForm.emergencyContact || ""} onChange={e => setEditForm({ ...editForm, emergencyContact: e.target.value })} className="mt-1" />
                    ) : (
                      <p className="text-sm">{member.emergencyContact || "—"}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Membership */}
            <Card className="bg-white shadow-sm border">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-primary" /> Membership
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Type</Label>
                    <p className="text-sm font-semibold">{member.membershipType}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Days Remaining</Label>
                    <p className={`text-2xl font-bold ${(member.daysRemaining || 0) <= 5 ? "text-red-600" : (member.daysRemaining || 0) <= 15 ? "text-amber-600" : "text-green-600"}`}>
                      {member.daysRemaining}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Status</Label>
                    <div className="mt-0.5">{getStatusBadge(member)}</div>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Last Payment</Label>
                    <p className="text-sm">{member.lastPaymentDate || "—"}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t">
                  <Button
                    data-testid="button-freeze-member"
                    size="sm"
                    variant="outline"
                    onClick={() => handleFreeze(member)}
                    className="gap-1"
                  >
                    {member.isFrozen ? <><Sun className="h-3.5 w-3.5" /> Unfreeze</> : <><Snowflake className="h-3.5 w-3.5" /> Freeze</>}
                  </Button>
                  <Button
                    data-testid="button-renew-member"
                    size="sm"
                    variant="outline"
                    onClick={() => handleRenew(member)}
                    className="gap-1"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Renew 30d
                  </Button>
                </div>

                <div className="pt-2 border-t">
                  <Label className="text-xs font-semibold mb-2 block">Day Management</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      data-testid="input-day-amount"
                      type="number"
                      value={dayAmount}
                      onChange={e => setDayAmount(e.target.value)}
                      className="w-20 h-9"
                      min="1"
                    />
                    <div className="flex gap-1">
                      <Button data-testid="button-quick-add-7" size="sm" variant="outline" onClick={() => handleAddDays(7)} className="h-9 text-xs">+7</Button>
                      <Button data-testid="button-quick-add-30" size="sm" variant="outline" onClick={() => handleAddDays(30)} className="h-9 text-xs">+30</Button>
                      <Button data-testid="button-quick-sub-1" size="sm" variant="outline" onClick={() => handleSubtractDays(1)} className="h-9 text-xs">-1</Button>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        data-testid="button-add-days"
                        size="sm"
                        onClick={() => handleAddDays(parseInt(dayAmount) || 0)}
                        className="h-9 gap-1"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </Button>
                      <Button
                        data-testid="button-subtract-days"
                        size="sm"
                        variant="outline"
                        onClick={() => handleSubtractDays(parseInt(dayAmount) || 0)}
                        className="h-9 gap-1"
                      >
                        <Minus className="h-3.5 w-3.5" /> Subtract
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Attendance */}
            <Card className="bg-white shadow-sm border">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary" /> Attendance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold">{checkInCount}</p>
                    <p className="text-xs text-muted-foreground">Total check-ins</p>
                  </div>
                  <Button
                    data-testid="button-manual-checkin"
                    size="sm"
                    onClick={() => handleCheckIn(member)}
                    className="gap-1"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Manual Check-In
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Notes */}
            <Card className="bg-white shadow-sm border">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" /> Notes
                  </CardTitle>
                  {!editingNotes ? (
                    <Button data-testid="button-edit-notes" variant="ghost" size="sm" onClick={() => setEditingNotes(true)} className="gap-1">
                      <Edit2 className="h-3.5 w-3.5" /> Edit
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button data-testid="button-save-notes" size="sm" onClick={handleSaveNotes} disabled={isSaving} className="gap-1">
                        <Save className="h-3.5 w-3.5" /> Save
                      </Button>
                      <Button data-testid="button-cancel-notes" variant="ghost" size="sm" onClick={() => setEditingNotes(false)}>
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {editingNotes ? (
                  <Textarea
                    data-testid="textarea-edit-notes"
                    value={editForm.notes || ""}
                    onChange={e => setEditForm({ ...editForm, notes: e.target.value })}
                    placeholder="Private admin notes..."
                    rows={4}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {member.notes || "No notes yet."}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Activity */}
            {memberLogs.length > 0 && (
              <Card className="bg-white shadow-sm border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <History className="h-4 w-4 text-primary" /> Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {memberLogs.slice(0, 15).map(log => (
                      <div key={log.id} className="flex flex-wrap items-center gap-2 text-xs py-1.5 border-b last:border-0">
                        <span className="text-muted-foreground shrink-0">
                          {(() => {
                            try { return formatDistanceToNow(new Date(log.timestamp), { addSuffix: true }); }
                            catch { return String(log.timestamp); }
                          })()}
                        </span>
                        <Badge variant="secondary" className="text-[10px] h-5">{log.action}</Badge>
                        {log.details && <span className="text-muted-foreground truncate">{log.details}</span>}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Danger Zone */}
            <Card className="bg-white shadow-sm border border-red-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-red-600 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" /> Danger Zone
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-3">
                  Permanently delete this member and all their data. This cannot be undone.
                </p>
                <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-delete-member" variant="destructive" size="sm" className="gap-1">
                      <Trash2 className="h-3.5 w-3.5" /> Delete Member
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Delete {member.fullName}?</DialogTitle>
                      <DialogDescription>
                        This action cannot be undone. This will permanently delete the member and all associated data.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button variant="ghost" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
                      <Button data-testid="button-confirm-delete" variant="destructive" onClick={handleDeleteMember}>
                        Delete Permanently
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>

            <div className="h-8" />
          </div>
        </motion.div>
      </AnimatePresence>
    );
  }

  // ============ MAIN VIEW ============
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key="main"
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -100, opacity: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="min-h-screen bg-gray-50/50"
        data-testid="admin-dashboard"
      >
        <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-4 md:space-y-6">
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight" data-testid="text-admin-title">Admin Dashboard</h1>
            <p className="text-muted-foreground text-sm">Manage members, announcements, and gym operations.</p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 md:space-y-6">
            <div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
              <TabsList className="bg-white border shadow-sm inline-flex w-auto min-w-max" data-testid="admin-tabs">
                <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
                <TabsTrigger value="members" data-testid="tab-members">Members</TabsTrigger>
                <TabsTrigger value="announcements" data-testid="tab-announcements">Announcements</TabsTrigger>
                <TabsTrigger value="activity" data-testid="tab-activity">Activity</TabsTrigger>
              </TabsList>
            </div>

            {/* ======= OVERVIEW TAB ======= */}
            <TabsContent value="overview" className="space-y-4 md:space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {[
                  { label: "Total", value: members.length, icon: Users, color: "text-primary", bg: "bg-primary/10", testId: "card-total-members" },
                  { label: "Active", value: activeMembers, icon: Activity, color: "text-green-600", bg: "bg-green-100", testId: "card-active-members" },
                  { label: "Expired", value: expiredMembers, icon: ShieldAlert, color: "text-red-600", bg: "bg-red-100", testId: "card-expired" },
                  { label: "Expiring", value: expiringSoon.length, icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-100", testId: "card-expiring-soon" },
                  { label: "Today", value: todayCheckIns.count, icon: CheckCircle2, color: "text-blue-600", bg: "bg-blue-100", testId: "card-checkins-today" },
                ].map((stat, i) => (
                  <motion.div
                    key={stat.testId}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Card className="bg-white shadow-sm border" data-testid={stat.testId}>
                      <CardContent className="p-3 md:p-4">
                        <div className="flex items-center gap-3">
                          <div className={`h-10 w-10 rounded-lg ${stat.bg} flex items-center justify-center shrink-0`}>
                            <stat.icon className={`h-5 w-5 ${stat.color}`} />
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground font-medium">{stat.label}</p>
                            <p className={`text-2xl font-bold ${stat.color}`} data-testid={`text-${stat.testId.replace("card-", "")}-count`}>{stat.value}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button data-testid="button-add-member" onClick={() => setIsAddMemberOpen(true)} className="gap-2">
                  <UserPlus className="h-4 w-4" /> Add Member
                </Button>
                <Button data-testid="button-goto-announcements" variant="outline" onClick={() => setActiveTab("announcements")} className="gap-2">
                  <Megaphone className="h-4 w-4" /> Announcements
                </Button>
                <Button data-testid="button-goto-members" variant="outline" onClick={() => setActiveTab("members")} className="gap-2">
                  <Layers className="h-4 w-4" /> Manage Members
                </Button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <Card className="bg-white shadow-sm border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-500" /> Expiring Soon
                    </CardTitle>
                    <CardDescription>Members with ≤5 days remaining</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 max-h-64 overflow-y-auto">
                    {expiringSoon.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-4 text-center">No members expiring soon.</p>
                    ) : (
                      expiringSoon.map(m => (
                        <div key={m.id} data-testid={`expiring-member-${m.id}`} className="flex items-center justify-between p-2 rounded-lg bg-amber-50 border border-amber-100">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-sm truncate">{m.fullName}</p>
                            <p className="text-xs text-muted-foreground">{m.daysRemaining} days left</p>
                          </div>
                          <Button data-testid={`button-renew-quick-${m.id}`} size="sm" variant="outline" className="h-7 text-xs shrink-0 ml-2" onClick={() => handleRenew(m)}>Renew 30d</Button>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-white shadow-sm border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-red-500" /> Inactive Members
                    </CardTitle>
                    <CardDescription>Members with expired memberships</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 max-h-64 overflow-y-auto">
                    {members.filter(m => m.status === "Expired").length === 0 ? (
                      <p className="text-sm text-muted-foreground py-4 text-center">No expired members.</p>
                    ) : (
                      members.filter(m => m.status === "Expired").slice(0, 10).map(m => (
                        <div key={m.id} data-testid={`expired-member-${m.id}`} className="flex items-center justify-between p-2 rounded-lg bg-red-50 border border-red-100">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-sm truncate">{m.fullName}</p>
                            <p className="text-xs text-muted-foreground">{m.daysRemaining} days</p>
                          </div>
                          <Button data-testid={`button-renew-expired-${m.id}`} size="sm" variant="outline" className="h-7 text-xs shrink-0 ml-2" onClick={() => handleRenew(m)}>Renew 30d</Button>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* ======= MEMBERS TAB ======= */}
            <TabsContent value="members" className="space-y-4">
              <div className="sticky top-0 z-10 bg-gray-50/95 backdrop-blur pb-3 space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    data-testid="input-search-members"
                    placeholder="Search by name, phone, ID..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="pl-9 bg-white"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Select value={filter} onValueChange={v => setFilter(v as FilterType)}>
                    <SelectTrigger data-testid="select-filter-status" className="w-[140px] bg-white h-9">
                      <SelectValue placeholder="Filter" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Members</SelectItem>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Expired">Expired</SelectItem>
                      <SelectItem value="Expiring Soon">Expiring Soon</SelectItem>
                      <SelectItem value="Frozen">Frozen</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={sort} onValueChange={v => setSort(v as SortType)}>
                    <SelectTrigger data-testid="select-sort-members" className="w-[150px] bg-white h-9">
                      <SelectValue placeholder="Sort" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="name">Name</SelectItem>
                      <SelectItem value="daysRemaining">Days Remaining</SelectItem>
                      <SelectItem value="joinDate">Join Date</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex items-center gap-2 ml-auto">
                    <Checkbox
                      data-testid="checkbox-select-all"
                      checked={paginatedMembers.length > 0 && selectedIds.size === paginatedMembers.length}
                      onCheckedChange={toggleSelectAll}
                    />
                    <span className="text-xs text-muted-foreground">Select all</span>
                  </div>
                  <Button data-testid="button-add-member-tab" onClick={() => setIsAddMemberOpen(true)} className="gap-2 hidden md:flex">
                    <UserPlus className="h-4 w-4" /> Add
                  </Button>
                </div>
              </div>

              {/* Member Cards */}
              <div className="space-y-2">
                {paginatedMembers.length === 0 ? (
                  <Card className="bg-white shadow-sm border">
                    <CardContent className="p-8 text-center text-muted-foreground" data-testid="text-no-members">
                      No members found.
                    </CardContent>
                  </Card>
                ) : (
                  paginatedMembers.map((member, i) => (
                    <motion.div
                      key={member.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03, duration: 0.2 }}
                      whileHover={{ y: -2 }}
                      data-testid={`card-member-${member.id}`}
                      className="card-member"
                    >
                      <Card className="bg-white shadow-sm border rounded-xl cursor-pointer hover:shadow-md transition-shadow">
                        <CardContent className="p-3 md:p-4">
                          <div className="flex items-center gap-3">
                            <div onClick={e => e.stopPropagation()}>
                              <Checkbox
                                data-testid={`checkbox-member-${member.id}`}
                                checked={selectedIds.has(member.id)}
                                onCheckedChange={() => toggleSelect(member.id)}
                              />
                            </div>
                            <div onClick={() => openMemberDetail(member)} className="flex items-center gap-3 flex-1 min-w-0">
                              <MemberAvatar member={member} size={48} />
                              <div className="flex-1 min-w-0">
                                <p className="text-base font-semibold truncate" data-testid={`text-member-name-${member.id}`}>{member.fullName}</p>
                                <p className="text-sm text-muted-foreground truncate">{member.phone || member.email || member.username}</p>
                                {member.tag && <div className="mt-1">{getTagBadge(member.tag)}</div>}
                              </div>
                              <div className="flex flex-col items-end gap-1 shrink-0">
                                <div className="flex items-center gap-1.5">
                                  <StatusDot member={member} />
                                  <span className={`text-sm font-mono font-bold ${(member.daysRemaining || 0) <= 5 ? "text-red-600" : (member.daysRemaining || 0) <= 15 ? "text-amber-600" : "text-green-600"}`}>
                                    {member.daysRemaining}d
                                  </span>
                                </div>
                                <span className="text-[10px] text-muted-foreground">{member.membershipType}</span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))
                )}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between" data-testid="pagination">
                  <p className="text-sm text-muted-foreground">
                    {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filteredMembers.length)} of {filteredMembers.length}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button data-testid="button-prev-page" variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm font-medium px-2">{currentPage} / {totalPages}</span>
                    <Button data-testid="button-next-page" variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Bulk Action Bar */}
              <AnimatePresence>
                {selectedIds.size > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 50 }}
                    className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-lg z-50"
                  >
                    <Card className="bg-white shadow-2xl border-2 border-primary/20" data-testid="bulk-actions-bar">
                      <CardContent className="p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">{selectedIds.size} selected</span>
                          <div className="flex items-center gap-1">
                            <Input data-testid="input-bulk-days" type="number" value={bulkDays} onChange={e => setBulkDays(e.target.value)} className="w-16 h-8" />
                            <Button data-testid="button-bulk-add-days" size="sm" variant="outline" onClick={handleBulkAddDays} className="h-8 text-xs">+Days</Button>
                          </div>
                          <Button data-testid="button-bulk-freeze" size="sm" variant="outline" onClick={handleBulkFreeze} className="h-8 text-xs gap-1">
                            <Snowflake className="h-3 w-3" /> Freeze
                          </Button>
                          <Button data-testid="button-bulk-tag-vip" size="sm" variant="outline" onClick={() => handleBulkTag("VIP")} className="h-8 text-xs">VIP</Button>
                          <Button data-testid="button-bulk-tag-risk" size="sm" variant="outline" onClick={() => handleBulkTag("At Risk")} className="h-8 text-xs">At Risk</Button>
                          <Button data-testid="button-bulk-clear" size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())} className="h-8">
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* FAB for mobile */}
              <div className="md:hidden fixed bottom-6 right-6 z-40">
                <Button
                  data-testid="button-add-member-fab"
                  onClick={() => setIsAddMemberOpen(true)}
                  className="h-14 w-14 rounded-full shadow-lg p-0"
                >
                  <UserPlus className="h-6 w-6" />
                </Button>
              </div>
            </TabsContent>

            {/* ======= ANNOUNCEMENTS TAB ======= */}
            <TabsContent value="announcements" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Announcements</h2>
                  <p className="text-sm text-muted-foreground">Manage gym-wide announcements.</p>
                </div>
                <Dialog open={isAnnouncementOpen} onOpenChange={setIsAnnouncementOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-new-announcement" className="gap-2"><Plus className="h-4 w-4" /> New</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create Announcement</DialogTitle>
                      <DialogDescription>Post an announcement visible to all members.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateAnnouncement} className="space-y-4 py-2">
                      <div className="space-y-2">
                        <Label>Title</Label>
                        <Input data-testid="input-announcement-title" value={newAnnouncement.title} onChange={e => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })} placeholder="Announcement title" required />
                      </div>
                      <div className="space-y-2">
                        <Label>Content</Label>
                        <Textarea data-testid="input-announcement-content" value={newAnnouncement.content} onChange={e => setNewAnnouncement({ ...newAnnouncement, content: e.target.value })} placeholder="Write your announcement..." rows={4} required />
                      </div>
                      <div className="flex items-center gap-2">
                        <Checkbox data-testid="checkbox-announcement-pin" id="pinned" checked={newAnnouncement.isPinned} onCheckedChange={(c) => setNewAnnouncement({ ...newAnnouncement, isPinned: c as boolean })} />
                        <Label htmlFor="pinned" className="text-sm">Pin this announcement</Label>
                      </div>
                      <DialogFooter>
                        <Button data-testid="button-submit-announcement" type="submit">Post Announcement</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="space-y-3">
                {announcements.length === 0 ? (
                  <Card className="bg-white shadow-sm border">
                    <CardContent className="p-8 text-center text-muted-foreground">
                      No announcements yet. Create your first one.
                    </CardContent>
                  </Card>
                ) : (
                  announcements.map(a => (
                    <motion.div
                      key={a.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <Card data-testid={`announcement-${a.id}`} className="bg-white shadow-sm border">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                {a.isPinned && <Pin className="h-3.5 w-3.5 text-primary shrink-0" />}
                                <h3 className="font-semibold text-sm truncate">{a.title}</h3>
                              </div>
                              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{a.content}</p>
                              <p className="text-xs text-muted-foreground mt-2">
                                {(() => { try { return formatDistanceToNow(new Date(a.createdAt), { addSuffix: true }); } catch { return String(a.createdAt); } })()}
                              </p>
                            </div>
                            <Button
                              data-testid={`button-delete-announcement-${a.id}`}
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteAnnouncement(a.id)}
                              className="text-red-500 hover:text-red-700 shrink-0"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))
                )}
              </div>
            </TabsContent>

            {/* ======= ACTIVITY LOG TAB ======= */}
            <TabsContent value="activity" className="space-y-4">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Activity Log</h2>
                  <p className="text-sm text-muted-foreground">Track admin actions and member changes.</p>
                </div>
                <Input
                  data-testid="input-filter-logs"
                  placeholder="Filter by member ID or action..."
                  value={logFilterMember}
                  onChange={e => setLogFilterMember(e.target.value)}
                  className="w-full md:w-64 bg-white"
                />
              </div>

              <div className="space-y-2">
                {filteredLogs.length === 0 ? (
                  <Card className="bg-white shadow-sm border">
                    <CardContent className="p-8 text-center text-muted-foreground">
                      No activity logs found.
                    </CardContent>
                  </Card>
                ) : (
                  filteredLogs.slice(0, 50).map(log => (
                    <Card key={log.id} data-testid={`log-${log.id}`} className="bg-white shadow-sm border">
                      <CardContent className="p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="secondary" className="text-xs">{log.action}</Badge>
                          <span className="text-xs text-muted-foreground">
                            Member: {(() => {
                              const m = members.find(mm => mm.id === log.memberId);
                              return m ? m.fullName : log.memberId.slice(0, 8);
                            })()}
                          </span>
                          {log.details && <span className="text-xs text-muted-foreground truncate max-w-xs">— {log.details}</span>}
                          <span className="text-xs text-muted-foreground ml-auto shrink-0">
                            {(() => { try { return formatDistanceToNow(new Date(log.timestamp), { addSuffix: true }); } catch { return String(log.timestamp); } })()}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* ======= ADD MEMBER DIALOG ======= */}
        <Dialog open={isAddMemberOpen} onOpenChange={setIsAddMemberOpen}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Member</DialogTitle>
              <DialogDescription>Create a new gym member account.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateMember} className="space-y-4 py-2">
              <div className="flex justify-center">
                <div className="relative">
                  {newMember.profilePicture ? (
                    <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-primary/20">
                      <img src={newMember.profilePicture} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white text-xl font-bold border-2 border-primary/20">
                      {newMember.fullName ? getInitials(newMember.fullName) : <Camera className="h-6 w-6 opacity-60" />}
                    </div>
                  )}
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleProfilePictureUpload} />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full p-0"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Full Name *</Label>
                  <Input data-testid="input-new-fullname" value={newMember.fullName} onChange={e => setNewMember({ ...newMember, fullName: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Username *</Label>
                  <Input data-testid="input-new-username" value={newMember.username} onChange={e => setNewMember({ ...newMember, username: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Password *</Label>
                  <Input data-testid="input-new-password" type="password" value={newMember.password} onChange={e => setNewMember({ ...newMember, password: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Phone</Label>
                  <Input data-testid="input-new-phone" value={newMember.phone} onChange={e => setNewMember({ ...newMember, phone: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Email</Label>
                  <Input data-testid="input-new-email" type="email" value={newMember.email} onChange={e => setNewMember({ ...newMember, email: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Address</Label>
                  <Input data-testid="input-new-address" value={newMember.address} onChange={e => setNewMember({ ...newMember, address: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Date of Birth</Label>
                  <Input data-testid="input-new-dob" type="date" value={newMember.dateOfBirth} onChange={e => setNewMember({ ...newMember, dateOfBirth: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Emergency Contact</Label>
                  <Input data-testid="input-new-emergency" value={newMember.emergencyContact} onChange={e => setNewMember({ ...newMember, emergencyContact: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Membership Type</Label>
                  <Select value={newMember.membershipType} onValueChange={v => setNewMember({ ...newMember, membershipType: v })}>
                    <SelectTrigger data-testid="select-new-plan">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Monthly">Monthly</SelectItem>
                      <SelectItem value="3-Month">3 Months</SelectItem>
                      <SelectItem value="6-Month">6 Months</SelectItem>
                      <SelectItem value="Annual">Annual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Days</Label>
                  <Input data-testid="input-new-days" type="number" value={newMember.daysRemaining} onChange={e => setNewMember({ ...newMember, daysRemaining: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Notes</Label>
                <Textarea data-testid="input-new-notes" value={newMember.notes} onChange={e => setNewMember({ ...newMember, notes: e.target.value })} placeholder="Optional notes..." rows={3} />
              </div>
              <DialogFooter>
                <Button data-testid="button-submit-member" type="submit">Create Member</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </motion.div>
    </AnimatePresence>
  );
}
