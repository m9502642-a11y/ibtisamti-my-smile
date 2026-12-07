import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  Heart, Search, Plus, Trash2, Edit3, Stethoscope, Users, CreditCard, Banknote,
  Landmark, Calendar, Clock, Activity, FileDown, CloudUpload,
  UploadCloud, LogOut, X, AlertTriangle, FileText,
  DollarSign, Filter, Settings2, PieChart as PieIcon,
  KeyRound, Phone, Lock, ShieldCheck, Smartphone, RefreshCcw, Eye, EyeOff, ShieldAlert,
  Wifi, WifiOff, Cloud, History, Zap, Building2, Menu, ScrollText,
  Tag, Building, Wand2, SearchCheck, Save, ShoppingCart, Package, Boxes, Receipt, Pill,
  FileSpreadsheet, Download, Database, BarChart3, Layers, Wallet, Printer
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const requestApi = async (path: string, init?: RequestInit) => {
  let response: Response;
  try {
    response = await fetch(path, { ...init, credentials: "same-origin" });
  } catch {
    throw new Error("تعذر الاتصال بخادم النظام. تحقق من اتصال الإنترنت وإعدادات الخادم.");
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || "تعذر تنفيذ الطلب.");
    Object.assign(error, { status: response.status });
    throw error;
  }
  return result;
};

async function api(action: string, args: any) {
  return requestApi("/api/data", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...args }),
  });
}
const listCol = async (collection: string) => {
  const all: any[] = [];
  let cursor: string | undefined;
  do {
    const result = await api("records.list", { collection, cursor });
    all.push(...(result.records || []));
    cursor = result.next_cursor;
  } while (cursor);
  return all;
};
const createCol = async (collection: string, value: any) =>
  api("records.create", { collection, value });
const replaceCol = async (collection: string, id: string, value: any) =>
  api("records.replace", { collection, id, value });
const deleteCol = async (collection: string, id: string) =>
  api("records.delete", { collection, id });
const deduplicateCollection = async (collection: string, keyFn: (rec:any)=>string) => {
  try {
    const all = await listCol(collection);
    const map = new Map<string, any>(); const toDelete: string[] = [];
    for (const rec of all) {
      const key = keyFn(rec).trim().toLowerCase();
      if (!key) continue;
      if (!map.has(key)) map.set(key, rec);
      else toDelete.push(rec.id);
    }
    if (toDelete.length > 0) { for (const id of toDelete) { try { await deleteCol(collection, id); } catch {} } }
    return { uniqueCount: map.size, deleted: toDelete.length };
  } catch { return { uniqueCount: 0, deleted: 0 }; }
};

// --- Types & Constants ---
const isoNow = () => new Date().toISOString();
const nowTripoli = () => new Date().toLocaleString("ar-LY", { timeZone: "Africa/Tripoli" });
const formatTripoli = (iso: string) => { try { return new Date(iso).toLocaleString("ar-LY", { timeZone: "Africa/Tripoli", year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); } catch { return iso; } };
const specialties = ["تقويم","زراعة","تجميل","عام","جراحة","أطفال"];

// FULL 142 Treatments Array - No duplicates
const COMPANY_TREATMENTS_FULL = [
{"name":"كشف - DENTAL CH.UP","price":40},{"name":"مراجعة بعد شهر - FOLLOW UP","price":40},{"name":"تصوير رقمي - INTRA ORALY X-RAY","price":20},{"name":"تقرير طبي - MEDICAL REPORT","price":40},{"name":"طبعة تشخيصية - STUDY CAST","price":50},{"name":"كشف اخصائي لثه - PERIO CHECK","price":50},{"name":"تنظيف ترسبات الفكين - SCALLING","price":300},{"name":"علاج التهاب اللثة - GINGIVITIS TREATMENT","price":150},{"name":"قطع اللثة - GINGIVICTOMY","price":150},{"name":"جراحة اللثة المتضخمة - GINGIVOPLASTY","price":600},
{"name":"خلع بسيط - Simple tooth ext.","price":100},{"name":"خلع معقد - Complicated tooth ext.","price":250},{"name":"خلع مع خياطة - Ext. with suture","price":300},{"name":"خلع ضرس العقل بسيط - Simple ext. wisdom","price":100},{"name":"خلع بقايا جذر معقد","price":200},{"name":"خلع ضرس عقل معقد - Complex wisdom ext.","price":250},{"name":"انحشار ضرس العقل نسيج رخو - Soft tissue impaction","price":400},{"name":"انحشار عظمي جزئي - Partial bony impaction","price":400},{"name":"انحشار معقد - Complicated Impaction","price":650},{"name":"ناب منطمر - Canine impacted","price":750},
{"name":"حشو زجاجي مقوى - GLASS INOMER","price":250},{"name":"حشو كمبوزت مقوى - COMPOSITE","price":200},{"name":"حشو مؤقت - TEMPORARY FILLING","price":150},{"name":"حشو سطحين - FILLING 2 SURFACE","price":350},{"name":"حشو 3 أسطح - FILLING 3 SURFACE","price":400},{"name":"دعامة زجاجية + بناء - FIBER POST + CORE","price":500},{"name":"علاج عصب قناة واحدة - ROOT CANAL 1 CANAL","price":500},{"name":"علاج عصب قناتين - ROOT CANAL 2 CANAL","price":600},{"name":"علاج عصب 3 قنوات - ROOT CANAL 3 CANAL","price":800},{"name":"كشف أطفال - PEDIATRIC CHECK","price":50},
{"name":"خلع سنه لبني بسيط","price":80},{"name":"فلورايد - FLOURIDE","price":250},{"name":"حشو أطفال - TEMP FILLING CHILD","price":150},{"name":"حافظ مسافة - SPACE MAINTAINER","price":300},{"name":"واقي ليلي - NIGHT GUARD","price":300},{"name":"طقم سن واحد - SPOON DENTURE ONE TOOTH","price":400},{"name":"طقم مطاطي سن واحدة - SOFT SPOON ONE","price":400},{"name":"طقم الكروم - CHROM DENTURE","price":950},{"name":"اصلاح طقم - REPAIR DENTURE","price":250},{"name":"تاج زيركون - ZIRCON CROWN","price":600},
{"name":"قشور خزفية - LAMINATE VENEERS","price":1500},{"name":"تبييض منزلي - HOME BLEACHING","price":500},{"name":"تبييض عيادي - OFFICE BLEACHING ZOOM","price":1500},{"name":"زرعة واحدة - ONE IMPLANT","price":2500},{"name":"تاج زركون على زرعة","price":750},{"name":"طقم على زرعات 4 زرعات - 4 IMPLANT OVER DENTURE","price":8000},{"name":"تاج زوليد على زرعة - ZOLID CROWN FOR IMPLANT","price":1000},{"name":"رفع جيب خارجي - External sinus lifting","price":3000},{"name":"تطعيم لثة حر - Free gingival graft","price":400},{"name":"كشف تقويم - ORTHODONTIC EXAMINATION","price":50},
{"name":"تقويم متحرك فك واحد - REMOVABLE ORTHO","price":600},{"name":"تقويم ثابت معدني فك واحد - FIXED ORTHO METAL","price":1000},{"name":"اعادة تثبيت براكت معدني","price":60},{"name":"جهاز توسيع - URA EXPANSION","price":800},{"name":"8 زرعات + 12 تاج زوليد بورسلان","price":20000},{"name":"6 زرعات + 12 تاج زوليد بورسلان","price":15000},{"name":"أشعة بانوراما - OPG","price":80},{"name":"أشعة سيفالومترك - CEPH","price":80},{"name":"أشعة CBCT فك واحد","price":300},{"name":"تنظيف عميق - Deep Scaling","price":450},
{"name":"تلميع أسنان - Polishing","price":80},{"name":"سد شقوق - Fissure Sealant","price":120},{"name":"تطبيق فلورايد مركز - Fluoride Varnish","price":150},{"name":"خلع لبني مع حافظ مسافة مؤقت","price":120},{"name":"حشو أملغم - Amalgam Filling","price":180},{"name":"بناء ضوئي - Composite Buildup","price":280},{"name":"تبييض لثة - Gum Bleaching","price":300},{"name":"توريد لثة - Gingival Depigmentation","price":400},{"name":"تطويل تاج - Crown Lengthening","price":500},{"name":"قطع ذروة - Apicoectomy","price":700},
{"name":"إزالة كيس ذروي - Cyst Removal","price":900},{"name":"خياطة جرح - Suture","price":100},{"name":"إزالة خياطة - Suture Removal","price":50},{"name":"غيار جرح - Dressing","price":50},{"name":"مراجعة جراحة - Surgical Follow Up","price":50},{"name":"زراعة عظم - Bone Graft","price":1200},{"name":"غشاء عظمي - Membrane","price":600},{"name":"رفع جيب داخلي - Internal Sinus Lift","price":1500},{"name":"تثبيت طقم بـ 2 زرعات - 2 Implants Overdenture","price":6000},{"name":"طقم كامل علوي وسفلي - Complete Denture","price":1200},
{"name":"طقم جزئي أكريل - Partial Acrylic","price":700},{"name":"تيجان مؤقتة - Temporary Crown","price":150},{"name":"حشو عصب مؤقت - Temp RCT","price":200},{"name":"إعادة علاج عصب - Re-RCT","price":900},{"name":"وتد معدني - Metal Post","price":300},{"name":"تنظيف حول زرعة - Implant Cleaning","price":200},{"name":"كشف تقويم + صور - Ortho Exam Photos","price":150},{"name":"تقويم شفاف - Clear Aligner","price":3500},{"name":"مثبت متحرك - Removable Retainer","price":350},{"name":"مثبت دائم - Fixed Retainer","price":400},
{"name":"فك تقويم فك - Debond Arch","price":200},{"name":"سلسلة مطاطية - Power Chain","price":50},{"name":"إعادة ربط سلك - Re-ligation","price":60},{"name":"تركيب حلقة تقويم - Band Cementation","price":80},{"name":"تاج مؤقت على زرعة - Temp Implant Crown","price":350},{"name":"دعامة شفاء - Healing Abutment","price":200},{"name":"أخذ طبعة زرعات - Implant Impression","price":200},{"name":"تاج خزف على معدن - PFM Crown","price":500},{"name":"تاج E-max","price":650},{"name":"حشوة Inlay - Inlay","price":550},
{"name":"حشوة Onlay - Onlay","price":600},{"name":"جسر 3 وحدات زيركون - 3 Units Zircon Bridge","price":1800},{"name":"تبييض سن واحد داخلي - Internal Bleaching","price":250},{"name":"تقليم لثة تجميلي - Aesthetic Gingivectomy","price":350},{"name":"ربط أسنان متحركة - Splinting","price":400},{"name":"تنظيف تقويم - Ortho Cleaning","price":120},{"name":"خلع تقويم كامل - Full Debond","price":300},{"name":"إعادة تثبيت مثبت - Retainer Rebond","price":100},{"name":"قالب تبييض - Bleaching Tray","price":200},{"name":"كحت لثة مفتوح - Open Flap Curettage","price":800},
{"name":"تطعيم عظمي لثوي - Periodontal Bone Graft","price":1000},{"name":"زرعة تقويمية مؤقتة - TAD","price":600},{"name":"توسيع فك سريع - RPE","price":1200},{"name":"جهاز Twin Block","price":900},{"name":"جهاز Frankel","price":1000},{"name":"تقويم معدني فكين - Metal Both Arches","price":2000},{"name":"تقويم سيراميك فك واحد - Ceramic One Arch","price":1500},{"name":"تقويم سيراميك فكين - Ceramic Both","price":3000},{"name":"تاج زيركون ملون - Stained Zircon","price":700},{"name":"وجه تجميلي مؤقت - Temporary Veneer","price":200},
{"name":"إزالة جير وتلميع فك واحد - Scaling One Arch","price":180},{"name":"علاج حساسية - Desensitization","price":100},{"name":"كمبوزت تجميلي سن واحد - Composite Veneer One","price":300},{"name":"إعادة بناء كامل - Full Mouth Rehab Consultation","price":200},{"name":"خطة علاج مفصلة - Detailed Treatment Plan","price":100},{"name":"طبعة رقمية - Digital Impression Scan","price":150},{"name":"دليل جراحي زراعة - Surgical Guide","price":800},{"name":"زرعة فورية مع خلع - Immediate Implant","price":3000},{"name":"تاج فوري على زرعة - Immediate Load Crown","price":900},{"name":"طقم مرن كامل - Flexible Denture","price":1400},
{"name":"إصلاح كسر طقم بسيط - Simple Denture Repair","price":150},{"name":"إعادة تبطين طقم - Reline","price":300},{"name":"تبطين ناعم - Soft Reline","price":350},{"name":"تقويم أسنان لبني - Early Ortho","price":800},{"name":"متابعة تقويم شهرية - Monthly Ortho Visit","price":100},{"name":"أشعة إطباقية - Bitewing","price":30},{"name":"تخدير موضعي إضافي - Extra Anesthesia","price":20},{"name":"استشارة زراعة - Implant Consultation","price":80},{"name":"علاج خراج - Abscess Drainage","price":120},{"name":"إزالة دعامة - Post Removal","price":200},
{"name":"تلميع حشوة - Filling Polishing","price":60},{"name":"استشارة تجميلية - Aesthetic Consultation","price":70}
];

const DEFAULT_DATA_CLEANUP_KEY = "ibtisamti:cleanup:default-data-v1";
const cleanupDefaultData = async () => {
  const removeMatching = async (collection: string, predicate: (value: any) => boolean) => {
    const records = await listCol(collection);
    await Promise.all(records.filter(record => predicate(record.value)).map(record => deleteCol(collection, record.id)));
  };
  const defaultTreatments = new Map(COMPANY_TREATMENTS_FULL.map(item => [item.name.toLowerCase(), item.price]));
  const demoDoctors = new Set([
    "د. أحمد المنصوري|0912345678",
    "د. سارة الطرابلسي|0923456789",
    "د. خالد الزليتني|0911122233",
  ]);
  const demoPatients = new Set(["محمد علي الزنتاني|0910001111", "نور الهدى سالم|0920002222"]);
  const demoCompanyPatients = new Set(["أحمد الشركة|0911000001", "سارة الموظفة|0922000002"]);
  const demoPharmacyProducts = new Set([
    "مسكن ألم - Paracetamol 500mg",
    "مضاد حيوي - Amoxicillin 500mg",
    "غسول فم - Mouthwash",
    "معجون أسنان حساس - Sensitive Toothpaste",
  ]);

  await Promise.all([
    removeMatching("doctors", value => demoDoctors.has(`${value?.name}|${value?.phone}`)),
    removeMatching("patients", value => demoPatients.has(`${value?.name}|${value?.phone}`)),
    removeMatching("companyPatients", value => demoCompanyPatients.has(`${value?.name}|${value?.phone}`)),
    removeMatching("pharmacyProducts", value => demoPharmacyProducts.has(value?.name)),
    removeMatching("treatmentTypes", value =>
      defaultTreatments.get(String(value?.name || "").toLowerCase()) === Number(value?.defaultPrice),
    ),
    removeMatching("companyCatalog", value =>
      defaultTreatments.has(String(value?.name || "").toLowerCase()) &&
      (String(value?.description || "").startsWith("سعر خاص لمرضى الشركات - ") ||
        String(value?.description || "").startsWith("سعر خاص - ")),
    ),
  ]);
};

const BlueToothLogo = ({size=80, withRing=false}:{size?:number, withRing?:boolean})=>{
  return (
    <div style={{
      width:size, height:size,
      background:'#FFFFFF',
      borderRadius: size*0.32,
      border: withRing ? '1.5px solid rgba(37,99,235,0.12)' : '1px solid rgba(37,99,235,0.08)',
      display:'flex', alignItems:'center', justifyContent:'center',
      boxShadow: withRing ? '0 14px 32px rgba(37,99,235,0.16), 0 4px 12px rgba(236,72,153,0.10)' : '0 6px 18px rgba(37,99,235,0.10)',
      overflow:'hidden', position:'relative'
    }}>
      <img
        src="/my-smile-logo.jpg"
        alt="شعار مركز ابتسامتي"
        draggable={false}
        style={{width:size*1.1,height:size*0.72,objectFit:'cover',objectPosition:'center'}}
      />
    </div>
  );
};

export default function App(){
  const [isLoggedIn,setIsLoggedIn]=useState(false);
  const [currentUser,setCurrentUser]=useState<any>(null);
  const [loginUsername,setLoginUsername]=useState("");
  const [loginPin,setLoginPin]=useState("");
  const [loginError,setLoginError]=useState("");
  const [userList,setUserList]=useState<any[]>([]);
  const [newUserForm,setNewUserForm]=useState({username:"",pin:"",role:"reception"});
  const [usersLoading,setUsersLoading]=useState(false);
  const [pinChangeForm,setPinChangeForm]=useState({currentPin:"",newPin:""});
  const [doctors,setDoctors]=useState<any[]>([]); const [patients,setPatients]=useState<any[]>([]);
  const [companyPatients,setCompanyPatients]=useState<any[]>([]);
  const [treatments,setTreatments]=useState<any[]>([]); const [payments,setPayments]=useState<any[]>([]);
  const [companyTreatments,setCompanyTreatments]=useState<any[]>([]);
  const [companyPayments,setCompanyPayments]=useState<any[]>([]);
  const [treatmentTypes,setTreatmentTypes]=useState<any[]>([]);
  const [companyCatalog,setCompanyCatalog]=useState<any[]>([]);
  const [activities,setActivities]=useState<any[]>([]);
  const [backupMeta,setBackupMeta]=useState<any[]>([]); const [loading,setLoading]=useState(true);
  const [receipts,setReceipts]=useState<any[]>([]);
  const [pharmacyProducts,setPharmacyProducts]=useState<any[]>([]);
  const [pharmacySales,setPharmacySales]=useState<any[]>([]);
  // NEW COLLECTIONS
  const [companies,setCompanies]=useState<any[]>([]);
  const [doctorWithdrawals,setDoctorWithdrawals]=useState<any[]>([]);
  const [companyShortages,setCompanyShortages]=useState<any[]>([]);
  const [activeNav,setActiveNav]=useState<"regular"|"company"|"doctors"|"pharmacy"|"reports"|"settings"|"backup"|"accounting"|"receipt">("regular");
  const [searchQuery,setSearchQuery]=useState(""); const [filterDoctor,setFilterDoctor]=useState("الكل");
  const [searchCompanyQuery,setSearchCompanyQuery]=useState(""); const [filterCompanyDoctor,setFilterCompanyDoctor]=useState("الكل");
  const [selectedPatient,setSelectedPatient]=useState<any|null>(null);
  const [selectedCompanyPatient,setSelectedCompanyPatient]=useState<any|null>(null);
  const [patientTab,setPatientTab]=useState<"info"|"treatments"|"payments"|"notes"|"timeline">("info");
  const [companyPatientTab,setCompanyPatientTab]=useState<"info"|"treatments"|"payments"|"timeline">("info");
  const [showDoctorModal,setShowDoctorModal]=useState(false); const [editingDoctor,setEditingDoctor]=useState<any|null>(null);
  const [showPatientModal,setShowPatientModal]=useState(false); const [editingPatient,setEditingPatient]=useState<any|null>(null);
  const [showCompanyPatientModal,setShowCompanyPatientModal]=useState(false); const [editingCompanyPatient,setEditingCompanyPatient]=useState<any|null>(null);
  const [showCatalogModal,setShowCatalogModal]=useState(false); const [editingCatalog,setEditingCatalog]=useState<any|null>(null);
  const [showDeleteModal,setShowDeleteModal]=useState(false); const [deleteCodeInput,setDeleteCodeInput]=useState(""); const [pendingDelete,setPendingDelete]=useState<null|(()=>Promise<void>)>(null);
  const [toast,setToast]=useState<string|null>(null);
  const [doctorForm,setDoctorForm]=useState<any>({name:"",specialty:"عام",phone:"",color:"#2563EB",createdAt:isoNow()});
  const [patientForm,setPatientForm]=useState<any>({name:"",phone:"",age:25,gender:"ذكر",address:"",doctorId:"",notes:"",medicalHistory:"",createdAt:isoNow(), images:[] as string[]});
  const [companyPatientForm,setCompanyPatientForm]=useState<any>({name:"",companyName:"",phone:"",doctorId:"",createdAt:isoNow(),age:25,gender:"ذكر",address:"",notes:"",medicalHistory:""});
  const [treatmentForm,setTreatmentForm]=useState({type:"",price:0,notes:""});
  const [paymentForm,setPaymentForm]=useState({amount:0,method:"كاش" as any,last4:"",bankName:"",transactionId:""});
  const [companyTreatmentForm,setCompanyTreatmentForm]=useState({type:"",price:0,notes:""});
  const [companyTreatmentSearch,setCompanyTreatmentSearch]=useState("");
  const [showCompanySug,setShowCompanySug]=useState(false);
  const [regularTreatmentSearch,setRegularTreatmentSearch]=useState("");
  const [showRegularSug,setShowRegularSug]=useState(false);
  const [companyPaymentForm,setCompanyPaymentForm]=useState({amount:0,method:"كاش" as any,last4:"",bankName:"",transactionId:""});
  const [receiptForm,setReceiptForm]=useState({
    patientName:"",
    doctorName:"",
    treatments:[] as {type:string,price:number,id?:string}[],
    receiptNumber:Date.now().toString().slice(-4),
    notes:"",
    paid:0,
    paymentMethod:"كاش",
  });
  const [receiptTreatmentSearch,setReceiptTreatmentSearch]=useState("");
  const [receiptDoctorSearch,setReceiptDoctorSearch]=useState("");
  const [showReceiptSug,setShowReceiptSug]=useState(false);
  const [showReceiptDoctorSug,setShowReceiptDoctorSug]=useState(false);
  const [catalogForm,setCatalogForm]=useState<any>({name:"",price:300,companyName:"",description:"",createdAt:isoNow()});
  const [newTreatmentType,setNewTreatmentType]=useState({name:"",defaultPrice:100});
  const [editingTreatmentType,setEditingTreatmentType]=useState<any|null>(null);
  const [editingCompanyItem,setEditingCompanyItem]=useState<any|null>(null);
  const [companySettingsSearch,setCompanySettingsSearch]=useState("");
  const fileInputRef=useRef<HTMLInputElement>(null);

  // Pharmacy states
  const [pharmacyProductForm,setPharmacyProductForm]=useState<any>({name:"",price:0,quantity:0,description:"",category:"عام",createdAt:isoNow()});
  const [editingPharmacyProduct,setEditingPharmacyProduct]=useState<any|null>(null);
  const [showPharmacyProductModal,setShowPharmacyProductModal]=useState(false);
  const [pharmacySettingsSearch,setPharmacySettingsSearch]=useState("");
  const [pharmacyPageSearch,setPharmacyPageSearch]=useState("");
  const [pharmacySaleSearch,setPharmacySaleSearch]=useState("");
  const [showPharmacySaleSug,setShowPharmacySaleSug]=useState(false);
  const [pharmacySaleForm,setPharmacySaleForm]=useState<{productId:string,productName:string,quantity:number,unitPrice:number,customerName:string,paymentMethod:string}>({productId:"",productName:"",quantity:1,unitPrice:0,customerName:"",paymentMethod:"كاش"});
  const autocompleteRef = useRef<HTMLDivElement>(null);
  const autocompleteRefRegular = useRef<HTMLDivElement>(null);
  const pharmacyAutocompleteRef = useRef<HTMLDivElement>(null);
  const receiptAutocompleteRef=useRef<HTMLDivElement>(null);
  const receiptDoctorAutocompleteRef=useRef<HTMLDivElement>(null);
  const [pharmacySalesSearch,setPharmacySalesSearch]=useState("");

  // Reports
  const [reportRange,setReportRange]=useState<"today"|"month"|"all">("today");
  const [reportDoctor,setReportDoctor]=useState("الكل");

  // Accounting forms
  const [doctorWithdrawalForm,setDoctorWithdrawalForm]=useState({doctorId:"",amount:0,reason:""});
  const [companyShortageForm,setCompanyShortageForm]=useState({companyId:"",amount:0,reason:""});
  const [companyForm,setCompanyForm]=useState({name:"",phone:""});

  const [sidebarVisible,setSidebarVisible]=useState(true);
  const toggleSidebar = ()=>setSidebarVisible(v=>!v);
  const hideSidebar = ()=>setSidebarVisible(false);

  const [clinicSettingsRec,setClinicSettingsRec]=useState<any>(null);
  const [storedAdminPhone,setStoredAdminPhone]=useState<string>("");
  const [storedDeleteCode,setStoredDeleteCode]=useState<string>("");
  const [changeDeleteForm,setChangeDeleteForm]=useState({current:"",newCode:"",confirm:""});
  const [showCurrentDelete,setShowCurrentDelete]=useState(false);
  const [showNewDelete,setShowNewDelete]=useState(false);
  const [adminPhoneForm,setAdminPhoneForm]=useState("");

  const [isOnline,setIsOnline]=useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [clockNow,setClockNow]=useState(isoNow());

  useEffect(()=>{
    const handler = (e: MouseEvent) => {
      if(autocompleteRef.current && !autocompleteRef.current.contains(e.target as Node)) setShowCompanySug(false);
      if(autocompleteRefRegular.current && !autocompleteRefRegular.current.contains(e.target as Node)) setShowRegularSug(false);
      if(pharmacyAutocompleteRef.current && !pharmacyAutocompleteRef.current.contains(e.target as Node)) setShowPharmacySaleSug(false);
      if(receiptAutocompleteRef.current && !receiptAutocompleteRef.current.contains(e.target as Node)) setShowReceiptSug(false);
      if(receiptDoctorAutocompleteRef.current && !receiptDoctorAutocompleteRef.current.contains(e.target as Node)) setShowReceiptDoctorSug(false);
    };
    document.addEventListener('mousedown', handler);
    return ()=> document.removeEventListener('mousedown', handler);
  },[]);

  useEffect(()=>{
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline); window.addEventListener('offline', onOffline);
    setIsOnline(navigator.onLine);
    return ()=>{ window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOffline); };
  },[]);

  useEffect(()=>{
    const timer = window.setInterval(()=>setClockNow(isoNow()),60000);
    return ()=>window.clearInterval(timer);
  },[]);

  const saveClinicSettings = async (patch: {adminPhone?: string, deleteCode?: string}) => {
    try{
      const newPhone = patch.adminPhone !== undefined ? patch.adminPhone : storedAdminPhone;
      const newDelete = patch.deleteCode !== undefined ? patch.deleteCode : storedDeleteCode;
      const updatedValue = { ...(clinicSettingsRec?.value || {}), adminPhone: newPhone, deleteCode: newDelete, updatedAt: isoNow() };
      if(clinicSettingsRec){ const upd = await replaceCol("clinicSettings", clinicSettingsRec.id, updatedValue); setClinicSettingsRec(upd); }
      else { const created = await createCol("clinicSettings", { ...updatedValue, createdAt: isoNow() }); setClinicSettingsRec(created); }
      setStoredAdminPhone(newPhone); setStoredDeleteCode(newDelete);
      return true;
    }catch(e:any){ setToast(e.message||"فشل حفظ"); return false; }
  };

  const reloadAll=async()=>{
    setLoading(true);
    try{
      const [drs,pts,cpts,trs,pays,ctrs,cpays,tTypes,acts,bMeta,clinicSet,cat,phProd,phSales,comps,dW,cS,receiptRecords]=await Promise.all([listCol("doctors"),listCol("patients"),listCol("companyPatients"),listCol("treatments"),listCol("payments"),listCol("companyTreatments"),listCol("companyPayments"),listCol("treatmentTypes"),listCol("activities"),listCol("backupMeta"), listCol("clinicSettings"), listCol("companyCatalog"), listCol("pharmacyProducts"), listCol("pharmacySales"), listCol("companies"), listCol("doctorWithdrawals"), listCol("companyShortages"),listCol("receipts")]);
      setDoctors(drs); setPatients(pts); setCompanyPatients(cpts); setTreatments(trs); setPayments(pays); setCompanyTreatments(ctrs); setCompanyPayments(cpays); setTreatmentTypes(tTypes);
      setActivities(acts.sort((a:any,b:any)=>new Date(b.value.timestamp).getTime()-new Date(a.value.timestamp).getTime())); setBackupMeta(bMeta); setCompanyCatalog(cat); setPharmacyProducts(phProd); setPharmacySales(phSales);
      setCompanies(comps); setDoctorWithdrawals(dW); setCompanyShortages(cS);
      setReceipts(receiptRecords);

      const cRec = clinicSet[0] || null;
      const settings = cRec?.value || {};
      setClinicSettingsRec(cRec);
      setStoredAdminPhone(settings.adminPhone || "");
      setStoredDeleteCode(settings.deleteCode || "");
      setAdminPhoneForm(settings.adminPhone || "");

    }catch(e){
      console.error(e);
      setToast(e instanceof Error ? `تعذر تحميل بيانات المنظومة: ${e.message}` : "تعذر تحميل بيانات المنظومة");
    } finally{ setLoading(false); }
  };
  useEffect(()=>{
    let active = true;
    requestApi("/api/session")
      .then(async ({user})=>{
        if(!active) return;
        setCurrentUser(user);
        setIsLoggedIn(true);
        if(user.must_change_pin) setLoading(false);
        else await reloadAll();
      })
      .catch(error=>{
        if(!active) return;
        if(!(error instanceof Error && "status" in error && error.status === 401)){
          setLoginError(error instanceof Error ? error.message : "تعذر التحقق من الجلسة.");
        }
        setLoading(false);
      });
    return ()=>{ active=false; };
  },[]);
  useEffect(()=>{ if(toast){ const t=setTimeout(()=>setToast(null),3200); return ()=>clearTimeout(t);} },[toast]);

  const logActivity=async(action:string,entity:string,entityName:string,details:string,patientId?:string)=>{
    try{
      const act={action,entity,entityName,details,timestamp:isoNow(),patientId,user:"الإدارة",date:isoNow().slice(0,10)};
      const rec=await createCol("activities",act); setActivities(prev=>[rec,...prev].slice(0,200));
    }catch{}
  };
  const handleLogin=async()=>{
    try{
      const {user}=await requestApi("/api/login",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({username:loginUsername,pin:loginPin}),
      });
      setCurrentUser(user);
      setIsLoggedIn(true);
      setLoginError("");
      setLoginPin("");
      if(user.must_change_pin) setToast("غيّر رمز PIN المؤقت للمتابعة.");
      else void reloadAll();
    }catch(error){
      setLoginError(error instanceof Error ? error.message : "تعذر التحقق من رمز PIN.");
    }
  };
  const handleLogout=async()=>{
    try {
      await requestApi("/api/logout",{method:"POST"});
      setCurrentUser(null);
      setIsLoggedIn(false);
      setLoginPin("");
    }catch(error){
      setToast(error instanceof Error ? error.message : "تعذر تسجيل الخروج.");
    }
  };
  const loadUsers=async()=>{
    setUsersLoading(true);
    try{
      const {users}=await requestApi("/api/users");
      setUserList(users);
    }catch(error){
      setToast(error instanceof Error ? error.message : "تعذر تحميل المستخدمين.");
    }finally{
      setUsersLoading(false);
    }
  };
  useEffect(()=>{
    if(isLoggedIn && currentUser?.role==="admin" && activeNav==="settings") void loadUsers();
  },[isLoggedIn,currentUser?.role,activeNav]);
  const addUser=async()=>{
    const username=newUserForm.username.trim().toLowerCase();
    if(!/^[a-z0-9._-]{3,30}$/.test(username)){ setToast("اسم المستخدم من 3 إلى 30 حرفاً أو رقماً."); return; }
    if(!/^\d{4}$/.test(newUserForm.pin)){ setToast("رمز PIN يجب أن يكون 4 أرقام."); return; }
    try{
      const {user}=await requestApi("/api/users",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...newUserForm,username}),
      });
      setNewUserForm({username:"",pin:"",role:"reception"});
      setUserList(items=>[...items,user].sort((a,b)=>a.username.localeCompare(b.username)));
      setToast("تمت إضافة المستخدم.");
    }catch(error){
      setToast(error instanceof Error ? error.message : "تعذرت إضافة المستخدم.");
    }
  };
  const removeUser=async(user:any)=>{
    if(!window.confirm(`هل تريد حذف المستخدم ${user.username}؟`)) return;
    try{
      await requestApi("/api/users",{
        method:"DELETE",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id:user.id}),
      });
      setUserList(items=>items.filter(item=>item.id!==user.id));
      setToast("تم حذف المستخدم.");
    }catch(error){
      setToast(error instanceof Error ? error.message : "تعذر حذف المستخدم.");
    }
  };
  const updateOwnPin=async()=>{
    if(!/^\d{4}$/.test(pinChangeForm.currentPin)||!/^\d{4}$/.test(pinChangeForm.newPin)){
      setToast("رمز PIN الحالي والجديد يجب أن يتكونا من 4 أرقام.");
      return;
    }
    try{
      await requestApi("/api/account-pin",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify(pinChangeForm),
      });
      setCurrentUser((user:any)=>({...user,must_change_pin:false}));
      setPinChangeForm({currentPin:"",newPin:""});
      setToast("تم تغيير رمز PIN.");
      void reloadAll();
    }catch(error){
      setToast(error instanceof Error ? error.message : "تعذر تغيير رمز PIN.");
    }
  };
  const requestDelete=(action:()=>Promise<void>)=>{ setPendingDelete(()=>action); setDeleteCodeInput(""); setShowDeleteModal(true); };
  const confirmDelete=async()=>{
    if(!storedDeleteCode){ setToast("عيّن كود الحذف من الإعدادات أولاً"); return; }
    if(deleteCodeInput!==storedDeleteCode){ setToast("كود الحذف غير صحيح"); return; }
    if(pendingDelete){ try{ await pendingDelete(); setShowDeleteModal(false); setPendingDelete(null); setToast("تم الحذف بنجاح"); }catch(e:any){ setToast(e.message||"فشل الحذف"); } }
  };
  const openDoctorModal=(doc?:any)=>{ if(doc){ setEditingDoctor(doc); setDoctorForm(doc.value); } else { setEditingDoctor(null); setDoctorForm({name:"",specialty:"عام",phone:"",color:"#2563EB",createdAt:isoNow()}); } setShowDoctorModal(true); };
  const saveDoctor=async()=>{
    if(!doctorForm.name.trim()){ setToast("اسم الدكتور مطلوب"); return; }
    try{
      if(editingDoctor){ const upd=await replaceCol("doctors",editingDoctor.id,{...doctorForm,createdAt:editingDoctor.value.createdAt, updatedAt: isoNow()}); setDoctors(prev=>prev.map(d=>d.id===editingDoctor.id?upd:d)); await logActivity("تعديل دكتور","دكتور",doctorForm.name,`تعديل`); }
      else { const created=await createCol("doctors",{...doctorForm, updatedAt: isoNow()}); setDoctors(prev=>[...prev,created]); await logActivity("إضافة دكتور","دكتور",doctorForm.name,`إضافة جديد`); }
      setShowDoctorModal(false); setToast("تم الحفظ ✓");
    }catch(e:any){ setToast(e.message); }
  };
  const openPatientModal=(p?:any)=>{ if(p){ setEditingPatient(p); setPatientForm(p.value); } else { setEditingPatient(null); setPatientForm({name:"",phone:"",age:25,gender:"ذكر",address:"",doctorId:doctors[0]?.id||"",notes:"",medicalHistory:"",createdAt:isoNow(), images:[]}); } setShowPatientModal(true); };
  const openCompanyPatientModal=(p?:any)=>{ if(p){ setEditingCompanyPatient(p); setCompanyPatientForm(p.value); } else { setEditingCompanyPatient(null); setCompanyPatientForm({name:"",companyName:"",phone:"",doctorId:doctors[0]?.id||"",createdAt:isoNow(),age:25,gender:"ذكر",address:"",notes:"",medicalHistory:""}); } setShowCompanyPatientModal(true); };
  const openCatalogModal=(item?:any)=>{ if(item){ setEditingCatalog(item); setCatalogForm(item.value); } else { setEditingCatalog(null); setCatalogForm({name:"",price:300,companyName:"",description:"",createdAt:isoNow()}); } setShowCatalogModal(true); };
  const openPharmacyProductModal=(item?:any)=>{ if(item){ setEditingPharmacyProduct(item); setPharmacyProductForm(item.value); } else { setEditingPharmacyProduct(null); setPharmacyProductForm({name:"",price:0,quantity:0,description:"",category:"عام",createdAt:isoNow()}); } setShowPharmacyProductModal(true); };

  const savePatient=async()=>{
    if(!patientForm.name.trim()||!patientForm.phone.trim()||!patientForm.doctorId){ setToast("الاسم، الهاتف، واختيار الدكتور إجباري"); return; }
    const payload = {...patientForm, updatedAt: isoNow(), createdAt: editingPatient?.value?.createdAt || isoNow()};
    try {
      if(editingPatient){ const upd = await replaceCol("patients", editingPatient.id, payload); setPatients(prev=>prev.map(x=>x.id===editingPatient.id?upd:x)); if(selectedPatient?.id===editingPatient.id) setSelectedPatient(upd); await logActivity("تعديل مريض","مريض",patientForm.name,`تعديل`,editingPatient.id); }
      else { const created = await createCol("patients", payload); setPatients(prev=>[...prev,created]); await logActivity("إضافة مريض","مريض",patientForm.name,`إضافة جديد`,created.id); }
      setShowPatientModal(false); setToast("تم الحفظ ✓");
    } catch(e:any){ setToast(e.message); }
  };
  const saveCompanyPatient=async()=>{
    if(!companyPatientForm.name.trim()||!companyPatientForm.companyName.trim()||!companyPatientForm.phone.trim()||!companyPatientForm.doctorId){ setToast("الاسم، الشركة، الهاتف، والدكتور إجباري"); return; }
    const payload = {...companyPatientForm, updatedAt: isoNow(), createdAt: editingCompanyPatient?.value?.createdAt || isoNow()};
    try {
      if(editingCompanyPatient){ const upd=await replaceCol("companyPatients",editingCompanyPatient.id,payload); setCompanyPatients(prev=>prev.map(x=>x.id===editingCompanyPatient.id?upd:x)); if(selectedCompanyPatient?.id===editingCompanyPatient.id) setSelectedCompanyPatient(upd); await logActivity("تعديل مريض شركة","مرضى الشركات",companyPatientForm.name,`تعديل`,editingCompanyPatient.id); }
      else { const created=await createCol("companyPatients",payload); setCompanyPatients(prev=>[...prev,created]); await logActivity("إضافة مريض شركة","مرضى الشركات",companyPatientForm.name,`إضافة`,created.id); }
      setShowCompanyPatientModal(false); setToast("تم الحفظ ✓");
    } catch(e:any){ setToast(e.message); }
  };
  const saveCatalog=async()=>{
    if(!catalogForm.name.trim()|| catalogForm.price<=0){ setToast("اسم العلاج والسعر إجباري"); return; }
    const norm = catalogForm.name.trim().toLowerCase();
    const exists = companyCatalog.find((c:any)=> (c.value.name||"").trim().toLowerCase()===norm && c.id!==editingCatalog?.id);
    if (exists && !editingCatalog) { setToast("العلاج موجود مسبقاً"); return; }
    const payload = {...catalogForm, updatedAt: isoNow(), createdAt: editingCatalog?.value?.createdAt || isoNow()};
    try{
      if(editingCatalog){ const upd=await replaceCol("companyCatalog",editingCatalog.id,payload); setCompanyCatalog(prev=>prev.map(x=>x.id===editingCatalog.id?upd:x)); await logActivity("تعديل علاج شركة","علاجات الشركات",catalogForm.name,`تعديل`); }
      else { const created=await createCol("companyCatalog",payload); setCompanyCatalog(prev=>[...prev,created]); await logActivity("إضافة علاج شركة","علاجات الشركات",catalogForm.name,`إضافة جديد`); }
      setShowCatalogModal(false); setToast("تم الحفظ ✓");
    }catch(e:any){ setToast(e.message); }
  };
  const savePharmacyProduct=async()=>{
    if(!pharmacyProductForm.name.trim()){ setToast("اسم المنتج مطلوب"); return; }
    const norm = pharmacyProductForm.name.trim().toLowerCase();
    const exists = pharmacyProducts.find((c:any)=> (c.value.name||"").trim().toLowerCase()===norm && c.id!==editingPharmacyProduct?.id);
    if(exists && !editingPharmacyProduct){ setToast("المنتج موجود مسبقاً"); return; }
    const payload = {...pharmacyProductForm, name: pharmacyProductForm.name.trim(), price: Number(pharmacyProductForm.price), quantity: Number(pharmacyProductForm.quantity), updatedAt: isoNow(), createdAt: editingPharmacyProduct?.value?.createdAt || isoNow()};
    try{
      if(editingPharmacyProduct){ const upd=await replaceCol("pharmacyProducts",editingPharmacyProduct.id,payload); setPharmacyProducts(prev=>prev.map(x=>x.id===editingPharmacyProduct.id?upd:x)); await logActivity("تعديل منتج صيدلية","الصيدلية",payload.name,`تعديل ${payload.price} د.ل`); }
      else { const created=await createCol("pharmacyProducts",payload); setPharmacyProducts(prev=>[...prev,created]); await logActivity("إضافة منتج صيدلية","الصيدلية",payload.name,`إضافة ${payload.name}`); }
      setShowPharmacyProductModal(false); setToast("تم حفظ المنتج ✓");
    }catch(e:any){ setToast(e.message); }
  };
  const addPharmacySale=async()=>{
    if(!pharmacySaleForm.productId || !pharmacySaleForm.productName.trim()){ setToast("اختر المنتج"); return; }
    if(pharmacySaleForm.quantity<=0){ setToast("الكمية يجب أن تكون أكبر من صفر"); return; }
    const productRec = pharmacyProducts.find((p:any)=> p.id===pharmacySaleForm.productId);
    if(!productRec){ setToast("المنتج غير موجود"); return; }
    if(productRec.value.quantity < pharmacySaleForm.quantity){ setToast(`الكمية المتاحة فقط ${productRec.value.quantity}`); return; }
    const total = pharmacySaleForm.quantity * pharmacySaleForm.unitPrice;
    const payload: any = { productId: pharmacySaleForm.productId, productName: pharmacySaleForm.productName, quantity: Number(pharmacySaleForm.quantity), unitPrice: Number(pharmacySaleForm.unitPrice), totalPrice: total, paymentMethod: pharmacySaleForm.paymentMethod, customerName: pharmacySaleForm.customerName || "عميل عام", date: isoNow(), createdAt: isoNow(), updatedAt: isoNow() };
    try{
      const created = await createCol("pharmacySales", payload);
      setPharmacySales(prev=>[...prev, created]);
      const newQty = productRec.value.quantity - payload.quantity;
      const updProd = await replaceCol("pharmacyProducts", productRec.id, {...productRec.value, quantity: newQty, updatedAt: isoNow()});
      setPharmacyProducts(prev=>prev.map(x=>x.id===productRec.id?updProd:x));
      await logActivity("بيع صيدلية","الصيدلية",`${payload.productName} x${payload.quantity}`,`بيع ${payload.totalPrice} د.ل`);
      let receiptSaved = true;
      try{
        const receipt = await savePharmacyReceipt(created);
        setReceipts(prev=>[receipt,...prev]);
      }catch(error){
        console.error("تعذر حفظ إيصال الصيدلية", error);
        receiptSaved = false;
      }
      setToast(receiptSaved ? `تم البيع وحفظ الإيصال ✓ ${total} د.ل` : `تم البيع، لكن تعذر حفظ الإيصال ${total} د.ل`);
      setPharmacySaleForm({productId:"",productName:"",quantity:1,unitPrice:0,customerName:"",paymentMethod:"كاش"}); setPharmacySaleSearch(""); setShowPharmacySaleSug(false);
    }catch(e:any){ setToast(e.message); }
  };

  const getDoctorName=(id:string)=>{ const d=doctors.find(x=>x.id===id); return d?.value?.name||"غير محدد"; };
  const getDoctorColor=(id:string)=>{ const d=doctors.find(x=>x.id===id); return d?.value?.color||"#2563EB"; };

  const filteredPatients=useMemo(()=>{
    let list=patients;
    if(filterDoctor!=="الكل") list=list.filter(p=>p.value.doctorId===filterDoctor);
    if(searchQuery.trim()){
      const q=searchQuery.toLowerCase();
      list=list.filter(p=>{
        const v=p.value;
        const doctorName=getDoctorName(v.doctorId).toLowerCase();
        const patientTreatments=treatments.filter(t=>t.value.patientId===p.id);
        const patientPayments=payments.filter(payment=>payment.value.patientId===p.id);
        const dateValues=[v.createdAt,new Date(v.createdAt).toLocaleDateString("ar-LY"),formatTripoli(v.createdAt)];
        const searchableValues=[
          v.name,v.phone,doctorName,v.address,v.notes,v.medicalHistory,v.age,v.gender,
          ...dateValues,
          ...patientTreatments.flatMap(t=>[t.value.type,t.value.notes,t.value.price,t.value.date,formatTripoli(t.value.date)]),
          ...patientPayments.flatMap(payment=>[payment.value.amount,payment.value.method,payment.value.bankName,payment.value.transactionId,payment.value.date,formatTripoli(payment.value.date)]),
        ];
        return searchableValues.map(value=>String(value??"").toLowerCase()).join(" ").includes(q);
      });
    }
    return list;
  },[patients,searchQuery,filterDoctor,doctors,treatments,payments]);

  const filteredCompanyPatients=useMemo(()=>{
    let list=companyPatients;
    if(filterCompanyDoctor!=="الكل") list=list.filter(p=>p.value.doctorId===filterCompanyDoctor);
    if(searchCompanyQuery.trim()){
      const q=searchCompanyQuery.toLowerCase();
      list=list.filter(p=>{
        const v=p.value;
        const doctorName=getDoctorName(v.doctorId).toLowerCase();
        const patientTreatments=companyTreatments.filter(t=>t.value.patientId===p.id);
        const patientPayments=companyPayments.filter(payment=>payment.value.patientId===p.id);
        const dateValues=[v.createdAt,new Date(v.createdAt).toLocaleDateString("ar-LY"),formatTripoli(v.createdAt)];
        const searchableValues=[
          v.name,v.phone,v.companyName,doctorName,v.address,v.notes,v.medicalHistory,v.age,v.gender,
          ...dateValues,
          ...patientTreatments.flatMap(t=>[t.value.type,t.value.notes,t.value.price,t.value.date,formatTripoli(t.value.date)]),
          ...patientPayments.flatMap(payment=>[payment.value.amount,payment.value.method,payment.value.bankName,payment.value.transactionId,payment.value.date,formatTripoli(payment.value.date)]),
        ];
        return searchableValues.map(value=>String(value??"").toLowerCase()).join(" ").includes(q);
      });
    }
    return list;
  },[companyPatients,searchCompanyQuery,filterCompanyDoctor,doctors,companyTreatments,companyPayments]);

  const filteredCatalogForSettings=useMemo(()=>{
    if(!companySettingsSearch.trim()) return companyCatalog;
    const q=companySettingsSearch.toLowerCase();
    return companyCatalog.filter(c=>{ const v=c.value; return v.name.toLowerCase().includes(q)||(v.companyName||"").toLowerCase().includes(q)||(v.description||"").toLowerCase().includes(q); });
  },[companyCatalog,companySettingsSearch]);

  const filteredTreatmentTypesForSettings=useMemo(()=>{
    if(!pharmacySettingsSearch.trim() && !companySettingsSearch) return treatmentTypes;
    return treatmentTypes;
  },[treatmentTypes, pharmacySettingsSearch, companySettingsSearch]);

  const [regularSettingsSearch,setRegularSettingsSearch]=useState("");
  const filteredRegularSettings=useMemo(()=>{
    if(!regularSettingsSearch.trim()) return treatmentTypes;
    const q=regularSettingsSearch.toLowerCase();
    return treatmentTypes.filter(c=>{ const v=c.value; return v.name.toLowerCase().includes(q)|| String(v.defaultPrice).includes(q); });
  },[treatmentTypes,regularSettingsSearch]);

  const filteredPharmacyForSettings=useMemo(()=>{
    if(!pharmacySettingsSearch.trim()) return pharmacyProducts;
    const q=pharmacySettingsSearch.toLowerCase();
    return pharmacyProducts.filter(p=>{ const v=p.value; return v.name.toLowerCase().includes(q)||(v.category||"").toLowerCase().includes(q)||(v.description||"").toLowerCase().includes(q); });
  },[pharmacyProducts,pharmacySettingsSearch]);

  const filteredPharmacyForPage=useMemo(()=>{
    if(!pharmacyPageSearch.trim()) return pharmacyProducts;
    const q=pharmacyPageSearch.toLowerCase();
    return pharmacyProducts.filter(p=>{ const v=p.value; return v.name.toLowerCase().includes(q)||(v.category||"").toLowerCase().includes(q); });
  },[pharmacyProducts,pharmacyPageSearch]);

  const filteredPharmacySales=useMemo(()=>{
    if(!pharmacySalesSearch.trim()) return pharmacySales.sort((a,b)=>new Date(b.value.date).getTime()-new Date(a.value.date).getTime());
    const q=pharmacySalesSearch.toLowerCase();
    return pharmacySales.filter(s=>{ const v=s.value; return v.productName.toLowerCase().includes(q)||(v.customerName||"").toLowerCase().includes(q)||(v.paymentMethod||"").toLowerCase().includes(q); }).sort((a,b)=>new Date(b.value.date).getTime()-new Date(a.value.date).getTime());
  },[pharmacySales,pharmacySalesSearch]);

  const companyTreatmentSuggestions = useMemo(()=>{
    const q = companyTreatmentSearch.trim().toLowerCase();
    if(!q) return companyCatalog.slice(0,12);
    return companyCatalog.filter((c:any)=> c.value.name.toLowerCase().includes(q)).slice(0,12);
  },[companyCatalog, companyTreatmentSearch]);

  const regularTreatmentSuggestions = useMemo(()=>{
    const q = regularTreatmentSearch.trim().toLowerCase();
    if(!q) return treatmentTypes.slice(0,12);
    return treatmentTypes.filter((c:any)=> c.value.name.toLowerCase().includes(q)).slice(0,12);
  },[treatmentTypes, regularTreatmentSearch]);

  const pharmacySaleSuggestions = useMemo(()=>{
    const q = pharmacySaleSearch.trim().toLowerCase();
    if(!q) return pharmacyProducts.slice(0,12);
    return pharmacyProducts.filter((c:any)=> c.value.name.toLowerCase().includes(q)).slice(0,12);
  },[pharmacyProducts, pharmacySaleSearch]);

  const receiptTreatSuggestions = useMemo(()=>{
    const q=receiptTreatmentSearch.trim().toLowerCase();
    const matches=q ? treatmentTypes.filter((t:any)=>t.value.name.toLowerCase().includes(q)) : treatmentTypes;
    return matches.slice(0,12).map((t:any)=>({name:t.value.name,price:t.value.defaultPrice,id:t.id}));
  },[receiptTreatmentSearch,treatmentTypes]);

  const receiptDoctorSuggestions = useMemo(()=>{
    const q=receiptDoctorSearch.trim().toLowerCase();
    const matches=q ? doctors.filter((d:any)=>d.value.name.toLowerCase().includes(q)) : doctors;
    return matches.slice(0,10);
  },[receiptDoctorSearch,doctors]);

  const receiptTotal = useMemo(
    ()=>receiptForm.treatments.reduce((sum:number,treatment:any)=>sum+(Number(treatment.price)||0),0),
    [receiptForm.treatments],
  );

  const patientTreatments=useMemo(()=>{ if(!selectedPatient) return []; return treatments.filter(t=>t.value.patientId===selectedPatient.id).sort((a,b)=>new Date(b.value.date).getTime()-new Date(a.value.date).getTime()); },[treatments,selectedPatient]);
  const patientPayments=useMemo(()=>{ if(!selectedPatient) return []; return payments.filter(p=>p.value.patientId===selectedPatient.id).sort((a,b)=>new Date(b.value.date).getTime()-new Date(a.value.date).getTime()); },[payments,selectedPatient]);
  const patientActivities=useMemo(()=>{ if(!selectedPatient) return []; return activities.filter(a=>a.value.patientId===selectedPatient.id||a.value.entityName?.includes(selectedPatient.value.name)); },[activities,selectedPatient]);

  const companyPatientTreatments=useMemo(()=>{ if(!selectedCompanyPatient) return []; return companyTreatments.filter(t=>t.value.patientId===selectedCompanyPatient.id).sort((a,b)=>new Date(b.value.date).getTime()-new Date(a.value.date).getTime()); },[companyTreatments,selectedCompanyPatient]);
  const companyPatientPayments=useMemo(()=>{ if(!selectedCompanyPatient) return []; return companyPayments.filter(p=>p.value.patientId===selectedCompanyPatient.id).sort((a,b)=>new Date(b.value.date).getTime()-new Date(a.value.date).getTime()); },[companyPayments,selectedCompanyPatient]);
  const companyPatientActivities=useMemo(()=>{ if(!selectedCompanyPatient) return []; return activities.filter(a=>a.value.patientId===selectedCompanyPatient.id||a.value.entityName?.includes(selectedCompanyPatient.value.name)); },[activities,selectedCompanyPatient]);

  const totalTreatmentsCost=patientTreatments.reduce((s,t)=>s+(t.value.price||0),0);
  const totalPaid=patientPayments.reduce((s,p)=>s+(p.value.amount||0),0);
  const remaining=totalTreatmentsCost-totalPaid;
  const totalCompanyTreatmentsCost=companyPatientTreatments.reduce((s,t)=>s+(t.value.price||0),0);
  const totalCompanyPaid=companyPatientPayments.reduce((s,p)=>s+(p.value.amount||0),0);
  const remainingCompany=totalCompanyTreatmentsCost-totalCompanyPaid;

  // Reports calculations
  const todayStr=new Date().toISOString().slice(0,10);
  const thisMonthStr=new Date().toISOString().slice(0,7);
  const getFilteredForReports = (items:any[], dateKey="date")=>{
    let list=items;
    if(reportRange==="today") list=list.filter(p=> (p.value[dateKey]||p.value.createdAt||"").slice(0,10)===todayStr);
    if(reportRange==="month") list=list.filter(p=> (p.value[dateKey]||p.value.createdAt||"").slice(0,7)===thisMonthStr);
    if(reportDoctor!=="الكل") list=list.filter(p=> (p.value.doctorId||p.value.patientId && (patients.find(pp=>pp.id===p.value.patientId)?.value?.doctorId || companyPatients.find(pp=>pp.id===p.value.patientId)?.value?.doctorId))===reportDoctor || p.value.doctorId===reportDoctor);
    return list;
  };
  const reportPayments = getFilteredForReports([...payments, ...companyPayments]);
  const reportTreatments = getFilteredForReports([...treatments, ...companyTreatments]);
  const reportPharmacy = getFilteredForReports(pharmacySales);
  const revenueToday = reportPayments.reduce((s,p)=>s+(p.value.amount||0),0);
  const revenuePharmacyToday = reportPharmacy.reduce((s,p)=>s+(p.value.totalPrice||0),0);
  const revenueByMethod={ كاش: reportPayments.filter(p=>p.value.method==="كاش").reduce((s,p)=>s+p.value.amount,0), بطاقة: reportPayments.filter(p=>p.value.method==="بطاقة").reduce((s,p)=>s+p.value.amount,0), "تحويل مصرفي": reportPayments.filter(p=>p.value.method==="تحويل مصرفي").reduce((s,p)=>s+p.value.amount,0) };
  const chartData=[{name:"كاش",value:revenueByMethod.كاش,color:"#2563EB"},{name:"بطاقة",value:revenueByMethod.بطاقة,color:"#3B82F6"},{name:"تحويل",value:revenueByMethod["تحويل مصرفي"],color:"#93C5FD"}].filter(d=>d.value>0);

  const lastBackup=backupMeta[0]?.value?.lastBackupAt?formatTripoli(backupMeta[0].value.lastBackupAt):"لم يتم بعد";

  const todayPharmacySales = pharmacySales.filter(s=> s.value.date.slice(0,10)===todayStr);
  const revenuePharmacyAll = pharmacySales.reduce((s,rec)=> s + (rec.value.totalPrice||0),0);
  const revenuePharmacyDay = todayPharmacySales.reduce((s,rec)=> s + (rec.value.totalPrice||0),0);
  const inventoryValue = pharmacyProducts.reduce((s,rec)=> s + (rec.value.price * rec.value.quantity),0);
  const lowStockCount = pharmacyProducts.filter(p=> p.value.quantity <=5).length;

  // Accounting totals
  const totalIncomePatients = payments.reduce((s,p)=>s+(p.value.amount||0),0);
  const totalIncomeCompanyPatients = companyPayments.reduce((s,p)=>s+(p.value.amount||0),0);
  const totalIncomePharmacy = pharmacySales.reduce((s,p)=>s+(p.value.totalPrice||0),0);
  const totalIncomeAll = totalIncomePatients + totalIncomeCompanyPatients + totalIncomePharmacy;
  const totalDoctorWithdrawals = doctorWithdrawals.reduce((s,r)=> s + (r.value.amount||0),0);
  const totalCompanyShortages = companyShortages.reduce((s,r)=> s + (r.value.amount||0),0);
  const netAccounting = totalIncomeAll - totalDoctorWithdrawals - totalCompanyShortages;

  // Backup handlers
  const handleCloudBackup=async()=>{
    try{
      const now=isoNow();
      if(backupMeta.length>0){ const upd=await replaceCol("backupMeta",backupMeta[0].id,{lastBackupAt:now,dataSummary:`${patients.length+companyPatients.length} مريض`}); setBackupMeta([upd]); }
      else { const created=await createCol("backupMeta",{lastBackupAt:now,dataSummary:`${patients.length+companyPatients.length} مريض`}); setBackupMeta([created]); }
      await logActivity("تحديث سجل النسخ الاحتياطي","نظام","حفظ البيانات",`حفظ البيانات في Supabase - ${nowTripoli()}`);
      setToast("تم تحديث سجل النسخ الاحتياطي على Supabase");
    }catch(e:any){ setToast(e.message); }
  };
  const handleDownloadBackup=async()=>{
    const data={exportedAt:isoNow(),exportedAtTripoli:nowTripoli(),clinic:"مركز ابتسامتي My Smile",doctors:doctors.map(d=>({id:d.id,...d.value})),patients:patients.map(p=>({id:p.id,...p.value})),companyPatients:companyPatients.map(p=>({id:p.id,...p.value})),treatments:treatments.map(t=>({id:t.id,...t.value})),payments:payments.map(p=>({id:p.id,...p.value})),companyTreatments:companyTreatments.map(t=>({id:t.id,...t.value})),companyPayments:companyPayments.map(p=>({id:p.id,...p.value})),treatmentTypes:treatmentTypes.map(t=>({id:t.id,...t.value})),companyCatalog:companyCatalog.map(c=>({id:c.id,...c.value})),pharmacyProducts:pharmacyProducts.map(p=>({id:p.id,...p.value})),pharmacySales:pharmacySales.map(s=>({id:s.id,...s.value})),companies:companies.map(c=>({id:c.id,...c.value})),doctorWithdrawals:doctorWithdrawals.map(d=>({id:d.id,...d.value})),companyShortages:companyShortages.map(c=>({id:c.id,...c.value})),receipts:receipts.map(r=>({id:r.id,...r.value})),activities:activities.slice(0,200).map(a=>a.value)};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download=`my-smile-backup-${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(url);
    await logActivity("تصدير نسخة","نظام","تصدير",`تصدير نسخة - ${nowTripoli()}`); setToast("تم تحميل ملف النسخ JSON");
  };
  const handleDownloadExcel=()=>{
    const rows:any[]=[];
    rows.push(["نوع","الاسم","الهاتف","الدكتور","السعر/الرصيد","التاريخ"]);
    patients.forEach((p:any)=>{ rows.push(["عادي",p.value.name,p.value.phone,getDoctorName(p.value.doctorId),"",new Date(p.value.createdAt).toLocaleDateString("ar-LY")]); });
    companyPatients.forEach((p:any)=>{ rows.push(["شركة",`${p.value.name} (${p.value.companyName})`,p.value.phone,getDoctorName(p.value.doctorId),"",new Date(p.value.createdAt).toLocaleDateString("ar-LY")]); });
    treatments.forEach((t:any)=>{ const pat=patients.find(p=>p.id===t.value.patientId); rows.push(["علاج عادي",t.value.type,pat?.value?.name||"",getDoctorName(t.value.doctorId),t.value.price,new Date(t.value.date).toLocaleDateString("ar-LY")]); });
    companyTreatments.forEach((t:any)=>{ const pat=companyPatients.find(p=>p.id===t.value.patientId); rows.push(["علاج شركة",t.value.type,pat?.value?.name||"",getDoctorName(t.value.doctorId),t.value.price,new Date(t.value.date).toLocaleDateString("ar-LY")]); });
    payments.forEach((p:any)=>{ const pat=patients.find(pp=>pp.id===p.value.patientId); rows.push(["دفعة عادي",pat?.value?.name||"",p.value.method,"",p.value.amount,new Date(p.value.date).toLocaleDateString("ar-LY")]); });
    companyPayments.forEach((p:any)=>{ const pat=companyPatients.find(pp=>pp.id===p.value.patientId); rows.push(["دفعة شركة",pat?.value?.name||"",p.value.method,"",p.value.amount,new Date(p.value.date).toLocaleDateString("ar-LY")]); });
    pharmacySales.forEach((s:any)=>{ rows.push(["مبيعات صيدلية",s.value.productName,s.value.customerName,s.value.paymentMethod,s.value.totalPrice,new Date(s.value.date).toLocaleDateString("ar-LY")]); });
    doctorWithdrawals.forEach((w:any)=>{ rows.push(["سحب دكتور",w.value.doctorName,w.value.reason,"",w.value.amount,new Date(w.value.date).toLocaleDateString("ar-LY")]); });
    companyShortages.forEach((c:any)=>{ rows.push(["عجز شركة",c.value.companyName,c.value.reason,"",c.value.amount,new Date(c.value.date).toLocaleDateString("ar-LY")]); });
    const csvContent = "\uFEFF" + rows.map(r=> r.map((c:any)=> `"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob=new Blob([csvContent],{type:"text/csv;charset=utf-8;"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download=`my-smile-report-${new Date().toISOString().slice(0,10)}.csv`; a.click(); URL.revokeObjectURL(url); setToast("تم تحميل ملف Excel CSV");
  };
  const handleRestore=async(e:React.ChangeEvent<HTMLInputElement>)=>{
    const file=e.target.files?.[0]; if(!file) return;
    try{
      const text=await file.text(); const parsed=JSON.parse(text);
      if(!parsed.patients&&!parsed.doctors&&!parsed.companyPatients&&!parsed.pharmacyProducts) throw new Error("ملف غير صالح");
      for(const doc of parsed.doctors||[]){ const {id,...val}=doc; await createCol("doctors",val); }
      for(const pat of parsed.patients||[]){ const {id,...val}=pat; await createCol("patients",val); }
      for(const cpat of parsed.companyPatients||[]){ const {id,...val}=cpat; await createCol("companyPatients",val); }
      for(const tt of parsed.treatmentTypes||[]){ const {id,...val}=tt; await createCol("treatmentTypes",val); }
      for(const cat of parsed.companyCatalog||[]){ const {id,...val}=cat; await createCol("companyCatalog",val); }
      for(const pp of parsed.pharmacyProducts||[]){ const {id,...val}=pp; await createCol("pharmacyProducts",val); }
      for(const ps of parsed.pharmacySales||[]){ const {id,...val}=ps; await createCol("pharmacySales",val); }
      for(const co of parsed.companies||[]){ const {id,...val}=co; await createCol("companies",val); }
      for(const dw of parsed.doctorWithdrawals||[]){ const {id,...val}=dw; await createCol("doctorWithdrawals",val); }
      for(const cs of parsed.companyShortages||[]){ const {id,...val}=cs; await createCol("companyShortages",val); }
      for(const tr of parsed.treatments||[]){ const {id,...val}=tr; await createCol("treatments",val); }
      for(const pay of parsed.payments||[]){ const {id,...val}=pay; await createCol("payments",val); }
      for(const receipt of parsed.receipts||[]){ const {id,...val}=receipt; await createCol("receipts",val); }
      await reloadAll(); await logActivity("استعادة نسخة","نظام","استعادة",`استعادة من ${file.name}`); setToast("تمت الاستعادة بنجاح");
    }catch(err:any){ setToast("فشل الاستعادة: "+err.message); }
    if(fileInputRef.current) fileInputRef.current.value="";
  };

  const saveClinicReceipt = async (patient: any, payment: any, isCompany: boolean) => {
    const patientTreatments = (isCompany ? companyTreatments : treatments)
      .filter((treatment: any) => treatment.value.patientId === patient.id)
      .map((treatment: any) => ({
        name: treatment.value.type,
        price: Number(treatment.value.price) || 0,
        date: treatment.value.date,
      }));
    const previousPayments = (isCompany ? companyPayments : payments)
      .filter((item: any) => item.value.patientId === patient.id)
      .reduce((sum: number, item: any) => sum + (Number(item.value.amount) || 0), 0);
    const totalDue = patientTreatments.reduce((sum: number, item: any) => sum + item.price, 0);
    const value = {
      receiptNo: `#${String(Date.now()).slice(-6)}-${Math.random().toString(36).slice(2,5).toUpperCase()}`,
      paymentId: payment.id,
      receiptType: isCompany ? "company" : "regular",
      patientId: patient.id,
      patientName: patient.value.name,
      patientPhone: patient.value.phone || "",
      companyName: isCompany ? patient.value.companyName || "" : "",
      doctorName: getDoctorName(patient.value.doctorId),
      date: payment.value.date,
      method: payment.value.method,
      amount: Number(payment.value.amount) || 0,
      treatments: patientTreatments,
      totalDue,
      paidToDate: previousPayments + (Number(payment.value.amount) || 0),
      createdAt: isoNow(),
    };
    return createCol("receipts", value);
  };

  const savePharmacyReceipt = async (sale: any) => createCol("receipts", {
    receiptNo: `#${String(Date.now()).slice(-6)}-${Math.random().toString(36).slice(2,5).toUpperCase()}`,
    saleId: sale.id,
    receiptType: "pharmacy",
    patientName: sale.value.customerName || "عميل عام",
    patientPhone: "",
    doctorName: "",
    date: sale.value.date,
    method: sale.value.paymentMethod,
    amount: Number(sale.value.totalPrice) || 0,
    treatments: [{
      name: `${sale.value.productName} × ${sale.value.quantity}`,
      price: Number(sale.value.totalPrice) || 0,
      date: sale.value.date,
    }],
    totalDue: Number(sale.value.totalPrice) || 0,
    paidToDate: Number(sale.value.totalPrice) || 0,
    createdAt: isoNow(),
  });

  const addReceiptTreatment = (name:string,price:number) => {
    setReceiptForm(prev=>({
      ...prev,
      treatments:[...prev.treatments,{type:name,price:Number(price)||0,id:genUid()}],
    }));
    setReceiptTreatmentSearch("");
    setShowReceiptSug(false);
  };

  const removeReceiptTreatment = (index:number) => {
    setReceiptForm(prev=>({...prev,treatments:prev.treatments.filter((_,itemIndex)=>itemIndex!==index)}));
  };

  const generateNewReceiptNumber = () => {
    setReceiptForm(prev=>({...prev,receiptNumber:Date.now().toString().slice(-4)}));
  };

  const saveAndPrintManualReceipt = async () => {
    if(Number(receiptForm.paid)<0){
      setToast("المبلغ المدفوع لا يمكن أن يكون بالسالب");
      return;
    }

    const paid=Number(receiptForm.paid)||0;
    const value={
      receiptNo:`#${receiptForm.receiptNumber}`,
      receiptType:"manual",
      patientName:receiptForm.patientName.trim(),
      patientPhone:"",
      doctorName:receiptForm.doctorName.trim(),
      clinicLocation:"طرابلس السياحية",
      date:isoNow(),
      method:receiptForm.paymentMethod,
      amount:paid,
      treatments:receiptForm.treatments.map(({type,price})=>({name:type,price:Number(price)||0})),
      totalDue:receiptTotal,
      paidToDate:paid,
      notes:receiptForm.notes.trim(),
      createdAt:isoNow(),
    };
    try{
      const saved=await createCol("receipts",value);
      setReceipts(prev=>[saved,...prev]);
      await logActivity("إصدار إيصال يدوي","إيصالات",value.patientName,`إيصال ${value.receiptNo} بمبلغ ${paid} د.ل`);
      setToast("تم حفظ الإيصال وفتح نافذة الطباعة");
      setTimeout(()=>window.print(),250);
    }catch(error){
      setToast(error instanceof Error?`تعذر حفظ الإيصال: ${error.message}`:"تعذر حفظ الإيصال");
    }
  };

  const addTreatmentToPatient=async()=>{
    if(!selectedPatient) return; if(!treatmentForm.type.trim()){ setToast("اختر نوع العلاج"); return; }
    const payload: any = {patientId:selectedPatient.id,type:treatmentForm.type,price:Number(treatmentForm.price)||0,notes:treatmentForm.notes,date:isoNow(),doctorId:selectedPatient.value.doctorId, updatedAt: isoNow()};
    try{ const created=await createCol("treatments",payload); setTreatments(prev=>[...prev,created]); setTreatmentForm({type:"",price:0,notes:""}); setRegularTreatmentSearch(""); setShowRegularSug(false); await logActivity("إضافة علاج","علاج",treatmentForm.type,`علاج ${treatmentForm.type}`,selectedPatient.id); setToast("تمت إضافة العلاج ✓"); }
    catch(e:any){ setToast(e.message); }
  };
  const addPaymentToPatient=async()=>{
    if(!selectedPatient) return; if(paymentForm.amount<=0){ setToast("المبلغ يجب أن يكون أكبر من صفر"); return; } if(paymentForm.method==="بطاقة"&&paymentForm.last4.length!==4){ setToast("أدخل آخر 4 أرقام"); return; } if(paymentForm.method==="تحويل مصرفي"&&(!paymentForm.bankName||!paymentForm.transactionId)){ setToast("اسم المصرف ورقم العملية مطلوب"); return; }
    const pay: any={patientId:selectedPatient.id,amount:paymentForm.amount,method:paymentForm.method,last4:paymentForm.last4,bankName:paymentForm.bankName,transactionId:paymentForm.transactionId,date:isoNow(), updatedAt: isoNow()};
    try{
      const created=await createCol("payments",pay);
      setPayments(prev=>[...prev,created]);
      setPaymentForm({amount:0,method:"كاش",last4:"",bankName:"",transactionId:""});
      await logActivity("دفعة مالية","مالية",`${paymentForm.amount} د.ل`,`دفع`,selectedPatient.id);
      try{
        const receipt=await saveClinicReceipt(selectedPatient,created,false);
        setReceipts(prev=>[receipt,...prev]);
        setToast("تم تسجيل الدفعة وحفظ الإيصال");
      }catch(error){
        console.error("تعذر حفظ إيصال الدفعة",error);
        setToast("تم تسجيل الدفعة، لكن تعذر حفظ نسخة الإيصال");
      }
    }
    catch(e:any){ setToast(e.message); }
  };
  const addCompanyTreatment=async()=>{
    if(!selectedCompanyPatient) return; if(!companyTreatmentForm.type.trim()){ setToast("اختر نوع العلاج"); return; }
    const payload: any = {patientId:selectedCompanyPatient.id,type:companyTreatmentForm.type,price:Number(companyTreatmentForm.price)||0,notes:companyTreatmentForm.notes,date:isoNow(),doctorId:selectedCompanyPatient.value.doctorId, updatedAt: isoNow()};
    try{ const created=await createCol("companyTreatments",payload); setCompanyTreatments(prev=>[...prev,created]); setCompanyTreatmentForm({type:"",price:0,notes:""}); setCompanyTreatmentSearch(""); setShowCompanySug(false); await logActivity("إضافة علاج شركة","علاج",companyTreatmentForm.type,`علاج شركة`,selectedCompanyPatient.id); setToast("تمت الإضافة ✓"); }
    catch(e:any){ setToast(e.message); }
  };
  const addCompanyPayment=async()=>{
    if(!selectedCompanyPatient) return; if(companyPaymentForm.amount<=0){ setToast("المبلغ يجب أن يكون أكبر من صفر"); return; } if(companyPaymentForm.method==="بطاقة"&&companyPaymentForm.last4.length!==4){ setToast("أدخل آخر 4 أرقام"); return; } if(companyPaymentForm.method==="تحويل مصرفي"&&(!companyPaymentForm.bankName||!companyPaymentForm.transactionId)){ setToast("اسم المصرف ورقم العملية مطلوب"); return; }
    const pay: any={patientId:selectedCompanyPatient.id,amount:companyPaymentForm.amount,method:companyPaymentForm.method,last4:companyPaymentForm.last4,bankName:companyPaymentForm.bankName,transactionId:companyPaymentForm.transactionId,date:isoNow(), updatedAt: isoNow()};
    try{
      const created=await createCol("companyPayments",pay);
      setCompanyPayments(prev=>[...prev,created]);
      setCompanyPaymentForm({amount:0,method:"كاش",last4:"",bankName:"",transactionId:""});
      await logActivity("دفعة مالية شركة","مالية",`${companyPaymentForm.amount} د.ل`,`دفع شركة`,selectedCompanyPatient.id);
      try{
        const receipt=await saveClinicReceipt(selectedCompanyPatient,created,true);
        setReceipts(prev=>[receipt,...prev]);
        setToast("تم تسجيل الدفعة وحفظ الإيصال");
      }catch(error){
        console.error("تعذر حفظ إيصال دفعة الشركة",error);
        setToast("تم تسجيل الدفعة، لكن تعذر حفظ نسخة الإيصال");
      }
    }
    catch(e:any){ setToast(e.message); }
  };

  const safeDelete = async (collection: string, id: string, entityName: string)=>{
    await deleteCol(collection,id);
    if(collection==="patients") setPatients(prev=>prev.filter(x=>x.id!==id));
    if(collection==="companyPatients") setCompanyPatients(prev=>prev.filter(x=>x.id!==id));
    if(collection==="doctors") setDoctors(prev=>prev.filter(x=>x.id!==id));
    if(collection==="treatments") setTreatments(prev=>prev.filter(x=>x.id!==id));
    if(collection==="companyTreatments") setCompanyTreatments(prev=>prev.filter(x=>x.id!==id));
    if(collection==="payments") setPayments(prev=>prev.filter(x=>x.id!==id));
    if(collection==="companyPayments") setCompanyPayments(prev=>prev.filter(x=>x.id!==id));
    if(collection==="treatmentTypes") setTreatmentTypes(prev=>prev.filter(x=>x.id!==id));
    if(collection==="companyCatalog") setCompanyCatalog(prev=>prev.filter(x=>x.id!==id));
    if(collection==="pharmacyProducts") setPharmacyProducts(prev=>prev.filter(x=>x.id!==id));
    if(collection==="pharmacySales") setPharmacySales(prev=>prev.filter(x=>x.id!==id));
    if(collection==="companies") setCompanies(prev=>prev.filter(x=>x.id!==id));
    if(collection==="doctorWithdrawals") setDoctorWithdrawals(prev=>prev.filter(x=>x.id!==id));
    if(collection==="companyShortages") setCompanyShortages(prev=>prev.filter(x=>x.id!==id));
    await logActivity("حذف",collection,entityName,`حذف ${entityName}`);
  };

  const saveNewRegularType = async () => {
    if(!newTreatmentType.name.trim()){ setToast("اسم العلاج مطلوب"); return; }
    const norm = newTreatmentType.name.trim().toLowerCase();
    const exists = treatmentTypes.find((c:any)=> (c.value.name||"").trim().toLowerCase()===norm);
    if (exists) { setToast("العلاج موجود مسبقاً"); return; }
    const payload = { name: newTreatmentType.name.trim(), defaultPrice: Number(newTreatmentType.defaultPrice)||0, createdAt: isoNow(), updatedAt: isoNow() };
    try{ const created = await createCol("treatmentTypes", payload); setTreatmentTypes(prev=>[...prev, created]); setNewTreatmentType({name:"",defaultPrice:100}); await logActivity("إضافة نوع علاج عادي","إعدادات",payload.name,`إضافة ${payload.name}`); setToast(`تمت الإضافة ✓`); }catch(e:any){ setToast(e.message); }
  };
  const saveEditedRegularType = async () => {
    if(!editingTreatmentType) return;
    const id = editingTreatmentType.id;
    const payload = { ...editingTreatmentType.value, name: editingTreatmentType.value.name.trim(), defaultPrice: Number(editingTreatmentType.value.defaultPrice)||0, updatedAt: isoNow() };
    if(!payload.name){ setToast("الاسم مطلوب"); return; }
    try{ const upd = await replaceCol("treatmentTypes", id, payload); setTreatmentTypes(prev=>prev.map(x=>x.id===id?upd:x)); setEditingTreatmentType(null); await logActivity("تعديل نوع علاج عادي","إعدادات",payload.name,`تعديل`); setToast(`تم تعديل ✓`); }catch(e:any){ setToast(e.message); }
  };

  const handleChangeDeleteCode = async () => {
    if(!changeDeleteForm.newCode.trim() || !changeDeleteForm.confirm.trim()){ setToast("أدخل كود الحذف الجديد وتأكيده"); return; }
    if(storedDeleteCode && changeDeleteForm.current !== storedDeleteCode){ setToast("كود الحذف الحالي غير صحيح"); return; }
    if(changeDeleteForm.newCode.length < 4){ setToast("كود قصير جداً"); return; }
    if(changeDeleteForm.newCode !== changeDeleteForm.confirm){ setToast("التأكيد غير مطابق"); return; }
    const ok = await saveClinicSettings({ deleteCode: changeDeleteForm.newCode });
    if(ok){ setChangeDeleteForm({current:"",newCode:"",confirm:""}); await logActivity("تغيير كود الحذف","نظام","أمان",`تغيير كود الحذف - ${nowTripoli()}`); setToast("تم تغيير كود الحذف"); }
  };
  const handleSaveAdminPhone = async () => {
    const phone = adminPhoneForm.trim(); if(!phone){ setToast("أدخل رقم هاتف الإدارة"); return; } if(phone.length < 8){ setToast("رقم قصير جداً"); return; }
    const ok = await saveClinicSettings({ adminPhone: phone }); if(ok){ await logActivity("تحديث رقم الإدارة","نظام","أمان",`حفظ رقم ${phone}`); setToast(`تم حفظ رقم الإدارة: ${phone}`); }
  };

  // Accounting actions
  const saveCompany = async () => {
    if(!companyForm.name.trim()){ setToast("اسم الشركة مطلوب"); return; }
    const payload = { name: companyForm.name.trim(), phone: companyForm.phone.trim(), createdAt: isoNow(), updatedAt: isoNow() };
    try{
      const created = await createCol("companies", payload);
      setCompanies(prev=>[...prev, created]);
      setCompanyForm({name:"",phone:""});
      await logActivity("إضافة شركة","الحسابات",payload.name,`إضافة شركة ${payload.name}`);
      setToast("تمت إضافة الشركة ✓");
    }catch(e:any){ setToast(e.message); }
  };
  const addDoctorWithdrawal = async () => {
    if(!doctorWithdrawalForm.doctorId){ setToast("اختر الدكتور"); return; }
    if(doctorWithdrawalForm.amount<=0){ setToast("المبلغ يجب أن يكون أكبر من صفر"); return; }
    const doc = doctors.find(d=>d.id===doctorWithdrawalForm.doctorId);
    const payload = { doctorId: doctorWithdrawalForm.doctorId, doctorName: doc?.value?.name || "غير معروف", amount: Number(doctorWithdrawalForm.amount), reason: doctorWithdrawalForm.reason.trim() || "سحب", date: isoNow(), createdAt: isoNow(), updatedAt: isoNow() };
    try{
      const created = await createCol("doctorWithdrawals", payload);
      setDoctorWithdrawals(prev=>[...prev, created]);
      setDoctorWithdrawalForm({doctorId:"",amount:0,reason:""});
      await logActivity("سحب دكتور","الحسابات",payload.doctorName,`سحب ${payload.amount} د.ل - ${payload.reason}`);
      setToast("تم تسجيل سحب الدكتور ✓");
    }catch(e:any){ setToast(e.message); }
  };
  const addCompanyShortage = async () => {
    if(!companyShortageForm.companyId){ setToast("اختر الشركة"); return; }
    if(companyShortageForm.amount<=0){ setToast("المبلغ يجب أن يكون أكبر من صفر"); return; }
    const comp = companies.find(c=>c.id===companyShortageForm.companyId);
    const payload = { companyId: companyShortageForm.companyId, companyName: comp?.value?.name || "غير معروف", amount: Number(companyShortageForm.amount), reason: companyShortageForm.reason.trim() || "عجز", date: isoNow(), createdAt: isoNow(), updatedAt: isoNow() };
    try{
      const created = await createCol("companyShortages", payload);
      setCompanyShortages(prev=>[...prev, created]);
      setCompanyShortageForm({companyId:"",amount:0,reason:""});
      await logActivity("عجز شركة","الحسابات",payload.companyName,`عجز ${payload.amount} د.ل - ${payload.reason}`);
      setToast("تم تسجيل عجز الشركة ✓");
    }catch(e:any){ setToast(e.message); }
  };

  if(loading){
    return (
      <div dir="rtl" style={{boxSizing:"border-box",minHeight:"100vh"}} className="bg-white flex items-center justify-center">
        <div className="text-center">
          <BlueToothLogo size={88} withRing />
          <div className="mt-5 text-[18px] font-black text-[#1A202C]">مركز ابتسامتي <span className="text-[#2563EB]">My Smile</span></div>
          <div className="text-[13px] text-gray-400 font-normal mt-1">جاري تحميل النظام الكامل...</div>
          <div className="mt-3 w-8 h-8 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto"></div>
        </div>
      </div>
    );
  }

  return(
    <div dir="rtl" data-safe-area-inset-root style={{boxSizing:"border-box",paddingTop:"var(--safe-area-inset-top)",minHeight:"100vh",lineHeight:"1.7"}} className="bg-[#FFFFFF] text-[#1A202C] overflow-x-clip">
      {!isLoggedIn ? (
        <div className="bg-[#FFFFFF] min-h-[100vh] flex items-center justify-center p-4 relative overflow-hidden">
          <div className="absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-[#2563EB]/10 blur-[50px]" />
          <div className="absolute -bottom-32 -right-24 w-[520px] h-[520px] rounded-full bg-[#EC4899]/10 blur-[60px]" />
          <div className="relative w-full max-w-[440px] bg-white rounded-[28px] shadow-[0_20px_60px_rgba(37,99,235,0.14)] p-8 sm:p-10 border border-[#E2E8F0]">
            <div className="text-center">
              <div className="mx-auto flex justify-center mb-6"><BlueToothLogo size={96} withRing /></div>
              <h1 className="text-[34px] sm:text-[38px] font-black tracking-tight leading-[1.1] text-[#2563EB]">
                مركز ابتسامتي
                <span className="block font-[Manrope] font-extrabold text-[#2563EB] text-[26px] sm:text-[28px] tracking-wide mt-1">My Smile</span>
              </h1>
              <p className="text-[13px] text-[#A0AEC0] font-normal mt-3 tracking-wide leading-[1.6]">منظومة إدارة عيادة الأسنان</p>
              <div className="mt-5 h-[2px] w-20 bg-[#2563EB] mx-auto rounded-full opacity-80"></div>
              <div className="mt-2 flex items-center justify-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-[#2563EB]"></div>
                <div className="w-6 h-1 rounded-full bg-[#EC4899]/40"></div>
                <div className="w-2 h-2 rounded-full bg-[#EC4899]"></div>
              </div>
            </div>
            <div className="space-y-5 mt-8">
              <div>
                <label className="text-[12px] font-bold mb-2 block text-[#4A5568]">اسم المستخدم</label>
                <input value={loginUsername} onChange={e=>setLoginUsername(e.target.value.replace(/[^a-zA-Z0-9._-]/g,"").slice(0,30))} onKeyDown={e=>e.key==="Enter"&&handleLogin()} placeholder="admin" autoComplete="username" className="w-full h-[54px] rounded-2xl border-[1.5px] border-[#E2E8F0] bg-white px-5 text-[16px] font-bold text-[#1A202C] outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition" />
              </div>
              <div>
                <label className="text-[12px] font-bold mb-2 block text-[#4A5568]">رمز PIN (4 أرقام)</label>
                <input value={loginPin} onChange={e=>setLoginPin(e.target.value.replace(/\D/g,"").slice(0,4))} onKeyDown={e=>e.key==="Enter"&&handleLogin()} placeholder="••••" inputMode="numeric" pattern="[0-9]*" maxLength={4} autoComplete="current-password" className="w-full h-[54px] rounded-2xl border-[1.5px] border-[#E2E8F0] bg-white px-5 text-[20px] tracking-[0.5em] font-bold text-[#1A202C] outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition" type="password" />
                {loginError&&<p className="text-[13px] text-[#EF4444] mt-2 font-bold leading-[1.6]">{loginError}</p>}
              </div>
              <button onClick={handleLogin} className="w-full h-[52px] rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-extrabold text-[15px] shadow-[0_8px_20px_rgba(37,99,235,0.30)] transition flex items-center justify-center gap-2"><Lock className="w-4 h-4" /> دخول للمنظومة</button>
              <div className="text-center space-y-2 pt-1">
                <p className="text-[11px] text-gray-400 font-normal">{nowTripoli()} • {isOnline ? "متصل" : "غير متصل"}</p>
              </div>
            </div>
          </div>

        </div>
      ) : (
        <>
          {currentUser?.must_change_pin && (
            <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-sm">
              <div className="w-full max-w-[420px] space-y-4 rounded-[24px] border border-[#E2E8F0] bg-white p-6 shadow-2xl">
                <h2 className="text-[18px] font-extrabold text-[#1A202C]">غيّر رمز PIN المؤقت</h2>
                <p className="text-[13px] leading-6 text-[#4A5568]">لأمان الحساب، غيّر الرمز الافتراضي قبل استخدام النظام.</p>
                <input value={pinChangeForm.currentPin} onChange={e=>setPinChangeForm(p=>({...p,currentPin:e.target.value.replace(/\D/g,"").slice(0,4)}))} type="password" inputMode="numeric" maxLength={4} autoComplete="current-password" placeholder="رمز PIN الحالي" className="h-12 w-full rounded-2xl border border-[#E2E8F0] px-4 text-center text-[20px] tracking-[0.5em] outline-none focus:border-[#2563EB]" />
                <input value={pinChangeForm.newPin} onChange={e=>setPinChangeForm(p=>({...p,newPin:e.target.value.replace(/\D/g,"").slice(0,4)}))} type="password" inputMode="numeric" maxLength={4} autoComplete="new-password" placeholder="رمز PIN الجديد" className="h-12 w-full rounded-2xl border border-[#E2E8F0] px-4 text-center text-[20px] tracking-[0.5em] outline-none focus:border-[#2563EB]" />
                <button onClick={updateOwnPin} className="h-12 w-full rounded-full bg-[#2563EB] text-[14px] font-extrabold text-white">حفظ رمز PIN</button>
              </div>
            </div>
          )}
          <header data-safe-area-sticky-top style={{top:"var(--safe-area-inset-top)"}} className="sticky z-30 bg-white/90 backdrop-blur-xl border-b border-[#E2E8F0]">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button onClick={toggleSidebar} className="w-10 h-10 rounded-xl bg-[#F7FAFF] border border-[#E2E8F0] flex items-center justify-center hover:bg-[#EDF2FF] transition"><Menu className="w-5 h-5 text-[#2563EB]" /></button>
                <BlueToothLogo size={42} />
                <div><div className="font-black leading-[1.1] text-[16px] text-[#1A202C]">مركز ابتسامتي <span className="font-[Manrope] text-[#2563EB] text-[14px] font-extrabold">My Smile</span></div><div className="text-[11px] text-gray-400 font-normal flex items-center gap-1.5 mt-0.5"><Clock className="w-3 h-3" /> {formatTripoli(clockNow)}</div></div>
              </div>
              <div className="hidden md:flex items-center gap-2 bg-[#F7FAFF] border border-[#E2E8F0] rounded-full px-4 h-[42px] w-[360px] max-w-[38vw] focus-within:border-[#2563EB]/30 focus-within:bg-white transition">
                <Search className="w-4 h-4 text-[#2563EB]/40" /><input value={searchQuery} onChange={e=>{setSearchQuery(e.target.value);setSearchCompanyQuery(e.target.value);}} placeholder="بحث بالاسم، التاريخ، الدكتور، العلاج أو الدفعة..." className="flex-1 bg-transparent outline-none text-[13px] font-medium text-[#1A202C] placeholder:text-gray-400" />{searchQuery&&<button onClick={()=>{setSearchQuery("");setSearchCompanyQuery("");}} className="w-5 h-5 rounded-full bg-[#EDF2FF] flex items-center justify-center"><X className="w-3 h-3" /></button>}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={handleLogout} className="h-9 w-9 rounded-full bg-[#FEF2F2] text-[#EF4444] flex items-center justify-center border border-[#FECACA]"><LogOut className="w-4 h-4" /></button>
              </div>
            </div>
          </header>

          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 mt-5 flex gap-5 relative">
            {sidebarVisible && <div onClick={toggleSidebar} className="lg:hidden fixed inset-0 z-20 bg-[#1A202C]/20 backdrop-blur-[1px]" style={{top:"calc(var(--safe-area-inset-top) + 68px)"}} />}

            <aside onMouseLeave={()=>{if(window.innerWidth>=1024) hideSidebar();}} className={`
              ${sidebarVisible ? "translate-x-0 opacity-100" : "translate-x-full lg:translate-x-0 lg:hidden opacity-0 pointer-events-none"}
              fixed lg:sticky top-[68px] lg:top-[108px] right-0 z-20
              w-[300px] lg:w-[280px] h-[calc(100vh-68px)] lg:h-auto
              bg-white lg:bg-transparent
              border-l lg:border-l-0 border-[#E2E8F0]
              p-4 lg:p-0 overflow-y-auto
              transition-all duration-300 ease-in-out
              shadow-[-10px_0_30px_rgba(37,99,235,0.08)] lg:shadow-none
              ${sidebarVisible ? "lg:block" : "lg:hidden"}
            `} style={{top: sidebarVisible ? "calc(var(--safe-area-inset-top) + 68px)" : undefined}}>
              <div className="space-y-3">
                <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-2.5 flex flex-col gap-1 shadow-[0_4px_20px_rgba(37,99,235,0.06)]">
                  <div className="lg:hidden flex items-center justify-between px-2 py-2 mb-1">
                    <button onClick={toggleSidebar} className="w-7 h-7 rounded-full bg-[#EDF2FF] flex items-center justify-center"><X className="w-4 h-4" /></button>
                  </div>
                  {[
                    {id:"regular",label:"المرضى العاديين",icon:Users,count:patients.length, color:"#2563EB"},
                    {id:"company",label:"مرضى الشركات",icon:Building2,count:companyPatients.length, color:"#2563EB"},
                    {id:"doctors",label:"الدكاترة",icon:Stethoscope,count:doctors.length, color:"#2563EB"},
                    {id:"pharmacy",label:"الصيدلية / المتجر",icon:ShoppingCart,count:pharmacyProducts.length, color:"#EC4899"},
                    {id:"reports",label:"التقارير",icon:BarChart3, color:"#2563EB"},
                    {id:"settings",label:"الإعدادات",icon:Settings2, color:"#4A5568"},
                    {id:"backup",label:"النسخ الاحتياطي",icon:Database, color:"#4A5568"},
                    {id:"accounting",label:"الحسابات",icon:Wallet, color:"#2563EB"},
                    {id:"receipt",label:"طباعة واصل",icon:Receipt,color:"#2563EB"},
                  ].map(item=>(
                    <button key={item.id} onClick={()=>{setActiveNav(item.id as any); if(window.innerWidth<1024) setSidebarVisible(false);}} className={`h-11 rounded-[14px] px-3.5 flex items-center gap-2.5 text-[13px] font-bold whitespace-nowrap transition text-right w-full ${activeNav===item.id?"bg-[#2563EB] text-white shadow-[0_6px_16px_rgba(37,99,235,0.28)]":"text-[#4A5568] hover:bg-[#F7FAFF] hover:text-[#1A202C]"} ${item.id==="pharmacy" && activeNav!=="pharmacy" ? "border border-[#FCE7F3] bg-[#FDF2F8]/60" : ""} ${item.id==="accounting" && activeNav!=="accounting" ? "border border-[#DBEAFE] bg-[#EFF6FF]" : ""}`}><item.icon className={`w-[18px] h-[18px] ${item.id==="pharmacy" ? "text-[#EC4899]" : item.id==="accounting" ? "text-[#2563EB]" : ""}`} /> {item.label}{item.count!==undefined&&<span className={`mr-auto text-[11px] px-2 py-0.5 rounded-full font-bold ${activeNav===item.id?"bg-white/20 text-white": item.id==="pharmacy" ? "bg-[#FCE7F3] text-[#EC4899]" : item.id==="accounting" ? "bg-[#DBEAFE] text-[#2563EB]" : "bg-[#EDF2FF] text-[#2563EB]"}`}>{item.count}</span>}</button>
                  ))}
                </div>

                <div className="bg-[#1A202C] rounded-[20px] p-4 text-white relative overflow-hidden">
                  <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-[#2563EB]/20 blur-[8px]" />
                  <div className="absolute -bottom-6 -left-6 w-20 h-20 rounded-full bg-[#EC4899]/20 blur-[6px]" />
                  <div className="relative">
                    <div className="text-[11px] font-bold opacity-70">آخر حفظ محلي</div><div className="font-bold text-[12px] mt-1 leading-[1.5]">{lastBackup}</div>
                    <div className="grid grid-cols-2 gap-2 mt-3"><button onClick={handleCloudBackup} className="h-8 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center justify-center gap-1"><Save className="w-3 h-3" /> حفظ الآن</button><button onClick={handleDownloadBackup} className="h-8 rounded-full bg-white/10 text-white text-[11px] font-bold border border-white/10">تحميل JSON</button></div>
                    <div className="mt-3 p-2.5 rounded-xl bg-white/5 border border-white/10">
                      <div className="text-[10px] opacity-70 font-bold">الصافي المحاسبي</div>
                      <div className="text-[14px] font-extrabold mt-1">{netAccounting} د.ل</div>
                      <div className="text-[10px] opacity-60 mt-1">إجمالي {totalIncomeAll} - سحوبات {totalDoctorWithdrawals} - عجز {totalCompanyShortages}</div>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-3.5 shadow-sm">
                  <div className="text-[12px] font-bold mb-3 flex items-center gap-1.5"><Wand2 className="w-4 h-4 text-[#2563EB]" /> سريع</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={()=>{setActiveNav("pharmacy");}} className="h-11 rounded-xl bg-[#FDF2F8] border border-[#FCE7F3] text-[11px] font-bold text-[#1A202C] flex flex-col items-center justify-center gap-0.5 hover:border-[#EC4899]/20 transition"><ShoppingCart className="w-4 h-4 text-[#EC4899]" /> بيع صيدلية</button>
                    <button onClick={()=>openPatientModal()} className="h-11 rounded-xl bg-[#F7FAFF] border border-[#E2E8F0] text-[11px] font-bold text-[#1A202C] flex flex-col items-center justify-center gap-0.5 hover:border-[#2563EB]/20 hover:bg-[#EDF2FF] transition"><Plus className="w-4 h-4 text-[#2563EB]" /> مريض عادي</button>
                    <button onClick={()=>openCompanyPatientModal()} className="h-11 rounded-xl bg-[#EDF2FF] border border-[#C3D9FF] text-[11px] font-bold text-[#1A202C] flex flex-col items-center justify-center gap-0.5"><Building2 className="w-4 h-4 text-[#2563EB]" /> شركة</button>
                    <button onClick={()=>{setActiveNav("accounting");}} className="h-11 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-[11px] font-bold flex flex-col items-center justify-center gap-0.5"><Wallet className="w-4 h-4 text-[#2563EB]" /> حسابات</button>
                  </div>
                </div>
              </div>
            </aside>

            <main className="flex-1 min-w-0 space-y-5 pb-10">
              {/* REGULAR PATIENTS */}
              {activeNav==="regular"&&(
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-[20px] font-extrabold text-[#1A202C] flex items-center gap-2"><Users className="w-5 h-5 text-[#2563EB]" /> المرضى العاديين <span className="text-[#2563EB]">({filteredPatients.length})</span></h2><div className="flex items-center gap-2"><div className="flex items-center gap-2 bg-white border border-[#E2E8F0] rounded-full px-3 h-10 shadow-sm"><Filter className="w-4 h-4 text-[#2563EB]/50" /><select value={filterDoctor} onChange={e=>setFilterDoctor(e.target.value)} className="bg-transparent text-[12px] font-bold outline-none"><option value="الكل">كل الدكاترة</option>{doctors.map(d=><option key={d.id} value={d.id}>{d.value.name}</option>)}</select></div><button onClick={()=>openPatientModal()} className="h-10 px-4 rounded-full bg-[#2563EB] text-white text-[12px] font-bold flex items-center gap-1.5 shadow"><Plus className="w-4 h-4" /> مريض جديد</button></div></div>
                  <div className="bg-white border border-[#E2E8F0] rounded-full px-4 h-[48px] flex items-center gap-2 focus-within:border-[#2563EB]/30 shadow-sm"><Search className="w-4 h-4 text-[#2563EB]/40" /><input value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} placeholder="بحث موحد: اسم، تاريخ، دكتور، علاج..." className="flex-1 bg-transparent outline-none text-[13px] font-medium" /></div>
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {filteredPatients.map(p=>{
                      const v=p.value; const docColor=getDoctorColor(v.doctorId);
                      return (<div key={p.id} className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-[0_2px_12px_rgba(37,99,235,0.06)] hover:shadow-[0_8px_24px_rgba(37,99,235,0.10)] transition-all hover:-translate-y-0.5 group"><div className="flex items-start justify-between gap-2"><div className="flex gap-3"><div className="w-11 h-11 rounded-[12px] flex items-center justify-center text-white font-bold text-[14px] bg-[#2563EB]" style={{background:docColor}}>{v.name.charAt(0)}</div><div><div className="font-bold text-[13px] leading-tight">{v.name}</div><div className="text-[11px] text-[#718096] mt-0.5 flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{background:docColor}}></span>{getDoctorName(v.doctorId)}</div><div className="text-[11px] text-[#4A5568] mt-1">{v.phone} • {v.age} سنة</div></div></div><div className="flex gap-1"><button onClick={()=>openPatientModal(p)} className="w-7 h-7 rounded-full bg-[#F7FAFF] border border-[#E2E8F0] flex items-center justify-center"><Edit3 className="w-3 h-3 text-[#2563EB]" /></button><button onClick={()=>requestDelete(async()=>{ await safeDelete("patients", p.id, v.name); })} className="w-7 h-7 rounded-full bg-[#FEF2F2] border flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button></div></div><div className="mt-3 bg-[#F7FAFF] rounded-xl p-2.5 text-[11px] text-[#4A5568] line-clamp-2 border border-[#E2E8F0]">{v.address||"لا يوجد عنوان"} • {v.notes||"بدون ملاحظات"}</div>                      <div className="mt-3 flex gap-2"><button onClick={()=>{setSelectedPatient(p); setPatientTab("info");}} className="flex-1 h-8 rounded-full bg-[#1A202C] text-white text-[12px] font-bold">فتح ملف</button><div className="h-8 px-3 rounded-full bg-[#EDF2FF] text-[#2563EB] text-[10px] font-bold flex items-center gap-1 border border-[#E2E8F0]"><Calendar className="w-3 h-3" />{new Date(v.createdAt).toLocaleDateString("ar-LY")}</div></div></div>);
                    })}
                  </div>
                  {filteredPatients.length===0&&<div className="bg-white rounded-[20px] border border-dashed border-[#C3D9FF] p-10 text-center text-[13px] text-gray-400 font-bold">لا يوجد مرضى يطابقون البحث</div>}
                </div>
              )}

              {activeNav==="company"&&(
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-[20px] font-extrabold flex items-center gap-2 text-[#1A202C]"><Building2 className="w-5 h-5 text-[#2563EB]" /> مرضى الشركات <span className="text-[#2563EB]">({filteredCompanyPatients.length})</span></h2>
                    <div className="flex items-center gap-2"><div className="flex items-center gap-2 bg-white border border-[#E2E8F0] rounded-full px-3 h-10 shadow-sm"><Filter className="w-4 h-4 text-[#2563EB]/50" /><select value={filterCompanyDoctor} onChange={e=>setFilterCompanyDoctor(e.target.value)} className="bg-transparent text-[12px] font-bold outline-none"><option value="الكل">كل الدكاترة</option>{doctors.map(d=><option key={d.id} value={d.id}>{d.value.name}</option>)}</select></div><button onClick={()=>openCompanyPatientModal()} className="h-10 px-4 rounded-full bg-[#2563EB] text-white text-[12px] font-bold flex items-center gap-1.5 shadow"><Plus className="w-4 h-4" /> مريض شركة جديد</button></div>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-full px-4 h-[48px] flex items-center gap-2 shadow-sm"><Search className="w-4 h-4 text-[#2563EB]/40" /><input value={searchCompanyQuery} onChange={e=>setSearchCompanyQuery(e.target.value)} placeholder="بحث شركات: اسم، شركة، هاتف، دكتور..." className="flex-1 bg-transparent outline-none text-[13px] font-medium" />{searchCompanyQuery&&<button onClick={()=>setSearchCompanyQuery("")} className="w-5 h-5 rounded-full bg-[#EDF2FF] flex items-center justify-center"><X className="w-3 h-3" /></button>}</div>
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {filteredCompanyPatients.map(p=>{
                      const v=p.value; const docColor=getDoctorColor(v.doctorId);
                      return (<div key={p.id} className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5"><div className="flex items-start justify-between gap-2"><div className="flex gap-3"><div className="w-11 h-11 rounded-[12px] flex items-center justify-center text-white font-bold text-[14px] bg-[#2563EB]">{v.name.charAt(0)}</div><div className="flex-1 min-w-0"><div className="font-bold text-[13px] truncate">{v.name}</div><div className="text-[11px] text-[#4A5568] mt-0.5 flex items-center gap-1 truncate"><Building className="w-3 h-3 text-[#2563EB]" /> {v.companyName}</div><div className="text-[10px] text-[#718096] mt-1 flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{background:docColor}}></span>{getDoctorName(v.doctorId)} • {v.phone}</div></div></div><div className="flex gap-1"><button onClick={()=>openCompanyPatientModal(p)} className="w-7 h-7 rounded-full bg-[#EDF2FF] border border-[#C3D9FF] flex items-center justify-center"><Edit3 className="w-3 h-3 text-[#2563EB]" /></button><button onClick={()=>requestDelete(async()=>{ await safeDelete("companyPatients", p.id, v.name); })} className="w-7 h-7 rounded-full bg-[#FEF2F2] border flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button></div></div><div className="mt-3 bg-[#F7FAFF] rounded-xl p-2.5 text-[10px] text-[#4A5568] border border-[#E2E8F0]">الشركة: {v.companyName} • {v.address||"بدون عنوان"}</div><div className="mt-3 flex gap-2"><button onClick={()=>{setSelectedCompanyPatient(p); setCompanyPatientTab("info");}} className="flex-1 h-8 rounded-full bg-[#2563EB] text-white text-[12px] font-bold">فتح ملف الشركة</button><div className="h-8 px-3 rounded-full bg-[#EDF2FF] text-[#2563EB] text-[10px] font-bold flex items-center gap-1 border border-[#E2E8F0]"><Calendar className="w-3 h-3" />{new Date(v.createdAt).toLocaleDateString("ar-LY")}</div></div></div>);
                    })}
                  </div>
                  {filteredCompanyPatients.length===0&&<div className="bg-white rounded-[20px] border border-dashed border-[#C3D9FF] p-10 text-center"><Building2 className="w-8 h-8 text-[#93C5FD] mx-auto mb-2" /><div className="text-[13px] text-[#718096] font-bold">لا يوجد مرضى شركات</div></div>}
                </div>
              )}

              {activeNav==="doctors"&&(
                <div className="space-y-4">
                  <div className="flex items-center justify-between"><h2 className="text-[20px] font-extrabold text-[#1A202C]">الدكاترة <span className="text-[#2563EB]">({doctors.length})</span></h2><button onClick={()=>openDoctorModal()} className="h-10 px-4 rounded-full bg-[#2563EB] text-white text-[12px] font-bold flex items-center gap-1.5 shadow"><Plus className="w-4 h-4" /> دكتور جديد</button></div>
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {doctors.map(d=>{ const v=d.value; const count=patients.filter(p=>p.value.doctorId===d.id).length; const countCompany=companyPatients.filter(p=>p.value.doctorId===d.id).length; return (<div key={d.id} className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-[0_2px_12px_rgba(37,99,235,0.06)] hover:shadow-[0_8px_24px_rgba(37,99,235,0.10)] transition-all hover:-translate-y-0.5 relative overflow-hidden"><div className="absolute top-0 left-0 right-0 h-1 bg-[#2563EB]" style={{background:v.color}} /><div className="flex items-start justify-between"><div className="flex gap-3"><div className="w-12 h-12 rounded-[12px] flex items-center justify-center text-white font-bold text-[16px] shadow bg-[#2563EB]" style={{background:v.color}}>{v.name.split(" ")[1]?.[0]||v.name[0]}</div><div><div className="font-bold text-[13px] flex items-center gap-1">{v.name}</div><div className="text-[10px] mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F7FAFF] border border-[#E2E8F0] text-[#4A5568] font-bold">{v.specialty}</div><div className="text-[11px] text-[#718096] mt-1.5 font-bold">{v.phone}</div></div></div><div className="flex gap-1"><button onClick={()=>openDoctorModal(d)} className="w-7 h-7 rounded-full bg-[#F7FAFF] border border-[#E2E8F0] flex items-center justify-center"><Edit3 className="w-3 h-3 text-[#2563EB]" /></button><button onClick={()=>requestDelete(async()=>{ await safeDelete("doctors", d.id, v.name); })} className="w-7 h-7 rounded-full bg-[#FEF2F2] border flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button></div></div><div className="mt-3 flex items-center justify-between"><div className="text-[11px] text-[#718096] font-bold"><span className="font-bold text-[#1A202C]">{count}</span> عادي • <span className="font-bold text-[#2563EB]">{countCompany}</span> شركات</div><button onClick={()=>{setFilterDoctor(d.id); setActiveNav("regular");}} className="text-[10px] font-bold text-white px-2.5 py-1 rounded-full bg-[#2563EB]">عرض المرضى</button></div></div>); })}
                  </div>
                </div>
              )}

              {activeNav==="pharmacy" && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-[20px] font-extrabold flex items-center gap-2 text-[#1A202C]"><span className="w-9 h-9 rounded-xl bg-[#FDF2F8] border border-[#FCE7F3] flex items-center justify-center"><ShoppingCart className="w-5 h-5 text-[#EC4899]" /></span> الصيدلية / المتجر <span className="text-[#EC4899] text-[14px] font-bold">({pharmacyProducts.length} منتج - محاسبة مستقلة)</span></h2>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 bg-white border border-[#E2E8F0] rounded-full px-3 h-10 shadow-sm"><Search className="w-4 h-4 text-[#EC4899]/60" /><input value={pharmacyPageSearch} onChange={e=>setPharmacyPageSearch(e.target.value)} placeholder="بحث منتجات الصيدلية..." className="bg-transparent text-[12px] font-bold outline-none w-[140px]" /></div>
                      <button onClick={()=>openPharmacyProductModal()} className="h-10 px-4 rounded-full bg-[#2563EB] text-white text-[12px] font-bold flex items-center gap-1.5 shadow"><Plus className="w-4 h-4" /> منتج جديد</button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-sm relative overflow-hidden"><div className="absolute top-0 left-0 right-0 h-1 bg-[#2563EB]" /><div className="flex items-center justify-between"><div className="w-9 h-9 rounded-xl bg-[#EDF2FF] flex items-center justify-center"><DollarSign className="w-4 h-4 text-[#2563EB]" /></div><span className="text-[10px] bg-[#EDF2FF] text-[#2563EB] px-2 py-0.5 rounded-full font-bold border">اليوم</span></div><div className="text-[22px] font-extrabold mt-3 leading-none text-[#1A202C]">{revenuePharmacyDay} <span className="text-[12px]">د.ل</span></div><div className="text-[11px] text-[#718096] font-bold mt-1">{todayPharmacySales.length} عملية بيع</div></div>
                    <div className="bg-white rounded-[20px] border border-[#FCE7F3] p-4 shadow-sm relative overflow-hidden"><div className="absolute top-0 left-0 right-0 h-1 bg-[#EC4899]" /><div className="flex items-center justify-between"><div className="w-9 h-9 rounded-xl bg-[#FDF2F8] flex items-center justify-center"><Calendar className="w-4 h-4 text-[#EC4899]" /></div><span className="text-[10px] bg-[#FDF2F8] text-[#EC4899] px-2 py-0.5 rounded-full font-bold border">الشهر</span></div><div className="text-[22px] font-extrabold mt-3 leading-none text-[#1A202C]">{pharmacySales.filter(s=> s.value.date.slice(0,7)===thisMonthStr).reduce((s,r)=>s+r.value.totalPrice,0)} <span className="text-[12px]">د.ل</span></div><div className="text-[11px] text-[#718096] font-bold mt-1">{pharmacySales.filter(s=> s.value.date.slice(0,7)===thisMonthStr).length} عملية هذا الشهر</div></div>
                    <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-sm"><div className="flex items-center justify-between"><div className="w-9 h-9 rounded-xl bg-[#F0FFF4] flex items-center justify-center"><Package className="w-4 h-4 text-[#166534]" /></div><span className="text-[10px] bg-[#F0FFF4] text-[#166534] px-2 py-0.5 rounded-full font-bold border">مخزون</span></div><div className="text-[22px] font-extrabold mt-3 leading-none text-[#1A202C]">{inventoryValue} <span className="text-[12px]">د.ل</span></div><div className="text-[11px] text-[#718096] font-bold mt-1">{pharmacyProducts.length} منتج</div></div>
                    <div className="bg-[#FEF2F2] rounded-[20px] border border-[#FECACA] p-4 shadow-sm"><div className="flex items-center justify-between"><div className="w-9 h-9 rounded-xl bg-white border border-[#FECACA] flex items-center justify-center"><AlertTriangle className="w-4 h-4 text-[#DC2626]" /></div><span className="text-[10px] bg-white text-[#DC2626] px-2 py-0.5 rounded-full font-bold border">تنبيه</span></div><div className="text-[22px] font-extrabold mt-3 leading-none text-[#DC2626]">{lowStockCount}</div><div className="text-[11px] text-[#9D174D] font-bold mt-1">منتجات ≤5 قطع</div></div>
                  </div>

                  <div className="bg-white rounded-[20px] border border-[#2563EB]/15 p-5 shadow-[0_4px_20px_rgba(37,99,235,0.08)] relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#2563EB] to-[#EC4899]" />
                    <div className="flex items-center gap-2 mb-4"><div className="w-8 h-8 rounded-full bg-[#2563EB] text-white flex items-center justify-center"><ShoppingCart className="w-4 h-4" /></div><h3 className="font-bold text-[15px]">بيع سريع - مع اقتراحات بجانب حقل الإدخال</h3><span className="text-[10px] bg-[#FDF2F8] border border-[#FCE7F3] text-[#EC4899] px-2 py-0.5 rounded-full font-bold">محاسبة صيدلية مستقلة</span></div>

                    <div className="flex flex-col lg:flex-row gap-3 items-start">
                      <div className="relative flex-1 w-full" ref={pharmacyAutocompleteRef}>
                        <input
                          type="text"
                          placeholder="اكتب اسم المنتج - معجون، مسكن، غسول..."
                          autoComplete="off"
                          value={pharmacySaleSearch}
                          onChange={e=>{
                            const val=e.target.value;
                            setPharmacySaleSearch(val);
                            setPharmacySaleForm(prev=>({...prev, productName: val}));
                            const exact = pharmacyProducts.find((p:any)=> p.value.name.toLowerCase()===val.toLowerCase());
                            if(exact){
                              setPharmacySaleForm(prev=>({...prev, productId: exact.id, productName: exact.value.name, unitPrice: exact.value.price}));
                            } else {
                              setPharmacySaleForm(prev=>({...prev, productId: "", unitPrice: 0}));
                            }
                            setShowPharmacySaleSug(true);
                          }}
                          onFocus={()=>setShowPharmacySaleSug(true)}
                          className="w-full p-4 border-2 border-[#E2E8F0] rounded-2xl text-[13px] font-bold outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#EDF2FF] bg-white"
                        />
                        {showPharmacySaleSug && (
                          <div className="absolute top-full mt-2 bg-white border-2 border-[#C3D9FF] rounded-2xl shadow-xl max-h-80 overflow-y-auto z-50 w-full left-0 right-0">
                            {pharmacySaleSuggestions.length>0 ? pharmacySaleSuggestions.map((s:any)=>(
                              <button key={s.id} onClick={()=>{
                                setPharmacySaleSearch(s.value.name);
                                setPharmacySaleForm({productId: s.id, productName: s.value.name, quantity: 1, unitPrice: s.value.price, customerName: pharmacySaleForm.customerName, paymentMethod: pharmacySaleForm.paymentMethod});
                                setShowPharmacySaleSug(false);
                              }} className="w-full text-right px-4 py-3 hover:bg-[#EDF2FF] border-b border-[#F1F5F9] last:border-0 flex items-center justify-between gap-2 transition">
                                <div className="flex-1 text-right">
                                  <div className="font-bold text-[12px] text-[#1A202C] leading-[1.4]">{s.value.name}</div>
                                  <div className="text-[10px] text-[#718096]">متاح: {s.value.quantity} • {s.value.category} • {s.value.price} د.ل</div>
                                </div>
                                <div className="flex flex-col items-end gap-1 shrink-0">
                                  <span className="text-[11px] font-bold bg-[#2563EB] text-white px-2.5 py-1 rounded-full">{s.value.price} د.ل</span>
                                  {s.value.quantity<=5 && <span className="text-[9px] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] px-1.5 py-0.5 rounded-full font-bold">قليل!</span>}
                                </div>
                              </button>
                            )) : <div className="p-4 text-[12px] text-gray-400 text-center">لا يوجد منتجات - {pharmacyProducts.length} متاح</div>}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 w-full lg:w-auto">
                        <input type="number" min={1} placeholder="الكمية" value={pharmacySaleForm.quantity || ""} onChange={e=>setPharmacySaleForm(p=>({...p, quantity: Number(e.target.value)}))} className="w-24 p-4 border-2 border-[#E2E8F0] rounded-2xl text-[13px] font-bold outline-none focus:border-[#2563EB] bg-white" />
                        <input type="number" placeholder="سعر الوحدة" value={pharmacySaleForm.unitPrice || ""} onChange={e=>setPharmacySaleForm(p=>({...p, unitPrice: Number(e.target.value)}))} className="w-28 p-4 border-2 border-[#E2E8F0] rounded-2xl text-[13px] font-bold outline-none focus:border-[#2563EB] bg-white" />
                      </div>
                      <input placeholder="اسم العميل (اختياري)" value={pharmacySaleForm.customerName} onChange={e=>setPharmacySaleForm(p=>({...p, customerName: e.target.value}))} className="flex-1 lg:flex-initial lg:w-40 p-4 border-2 border-[#FCE7F3] rounded-2xl text-[12px] font-bold outline-none focus:border-[#EC4899] bg-[#FDF2F8]/50" />
                      <select value={pharmacySaleForm.paymentMethod} onChange={e=>setPharmacySaleForm(p=>({...p, paymentMethod: e.target.value}))} className="w-24 p-4 border-2 border-[#E2E8F0] rounded-2xl text-[11px] font-bold outline-none bg-white">
                        <option>كاش</option><option>بطاقة</option><option>تحويل مصرفي</option>
                      </select>
                      <div className="flex items-center gap-2">
                        <div className="h-[54px] px-4 rounded-2xl bg-[#1A202C] text-white text-[12px] font-bold flex flex-col items-center justify-center leading-[1.1]">
                          <span className="text-[10px] opacity-70">الإجمالي</span>
                          <span className="text-[14px] font-extrabold">{pharmacySaleForm.quantity * pharmacySaleForm.unitPrice} د.ل</span>
                        </div>
                        <button onClick={addPharmacySale} className="h-[54px] px-5 rounded-2xl bg-[#EC4899] hover:bg-[#DB2777] text-white text-[12px] font-bold flex items-center gap-1.5 shadow transition"><ShoppingCart className="w-4 h-4" /> بيع - صيدلية</button>
                      </div>
                    </div>
                    <div className="mt-3 text-[11px] text-[#4A5568] bg-[#F7FAFF] border border-[#E2E8F0] rounded-xl p-2.5 flex items-center gap-2"><SearchCheck className="w-4 h-4 text-[#2563EB]" /> <span><b>اقتراحات بجانب الحقل:</b> اكتب بداية الاسم، اختر من القائمة بجانب الإدخال، السعر يتعبأ تلقائياً. المحاسبة منفصلة تماماً عن العيادة.</span></div>
                  </div>

                  <div className="grid lg:grid-cols-3 gap-5">
                    <div className="lg:col-span-1 bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-sm">
                      <div className="flex items-center justify-between mb-3"><h3 className="font-bold text-[13px] flex items-center gap-1.5"><Package className="w-4 h-4 text-[#2563EB]" /> المخزون الحالي ({filteredPharmacyForPage.length})</h3><span className="text-[10px] bg-[#F0FFF4] border border-[#BBF7D0] text-[#166534] px-2 py-0.5 rounded-full font-bold">{inventoryValue} د.ل قيمة</span></div>
                      <div className="space-y-2 max-h-[420px] overflow-auto pr-1">
                        {filteredPharmacyForPage.map(p=>{
                          const v=p.value; const low = v.quantity<=5;
                          return (
                            <div key={p.id} className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${low ? "bg-[#FEF2F2] border-[#FECACA]" : "bg-[#F7FAFF] border-[#E2E8F0]"} hover:shadow-sm transition`}>
                              <div className="flex gap-2.5 flex-1 min-w-0">
                                <div className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 border ${low ? "bg-white border-[#FECACA]" : "bg-white border-[#E2E8F0]"}`}><Pill className={`w-4 h-4 ${low ? "text-[#DC2626]" : "text-[#2563EB]"}`} /></div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-bold text-[12px] leading-[1.3] truncate">{v.name}</div>
                                  <div className="text-[10px] text-[#718096] flex items-center gap-1 mt-0.5"><span className="px-1.5 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-[9px]">{v.category}</span> {v.price} د.ل • متاح {v.quantity}</div>
                                </div>
                              </div>
                              <div className="flex gap-1 shrink-0">
                                <button onClick={()=>openPharmacyProductModal(p)} className="w-6 h-6 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center"><Edit3 className="w-3 h-3 text-[#2563EB]" /></button>
                                <button onClick={()=>requestDelete(async()=>{ await safeDelete("pharmacyProducts", p.id, v.name); })} className="w-6 h-6 rounded-full bg-white border border-[#FECACA] flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button>
                              </div>
                            </div>
                          );
                        })}
                        {filteredPharmacyForPage.length===0 && <div className="text-center py-8 text-[12px] text-gray-400 font-bold">لا يوجد منتجات</div>}
                      </div>
                    </div>

                    <div className="lg:col-span-2 bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-sm">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-bold text-[13px] flex items-center gap-1.5"><Receipt className="w-4 h-4 text-[#EC4899]" /> سجل المبيعات - محاسبة مستقلة ({filteredPharmacySales.length})</h3>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1 bg-[#F7FAFF] border border-[#E2E8F0] rounded-full px-3 h-8"><Search className="w-3 h-3 text-[#EC4899]/60" /><input value={pharmacySalesSearch} onChange={e=>setPharmacySalesSearch(e.target.value)} placeholder="بحث مبيعات..." className="bg-transparent text-[11px] font-bold outline-none w-[100px]" /></div>
                          <span className="text-[10px] bg-[#2563EB] text-white px-2 py-1 rounded-full font-bold">{revenuePharmacyAll} د.ل إجمالي مستقل</span>
                        </div>
                      </div>
                      <div className="space-y-2 max-h-[420px] overflow-auto pr-1">
                        {filteredPharmacySales.map(s=>{
                          const v=s.value;
                          return (
                            <div key={s.id} className="p-3 rounded-2xl border border-[#E2E8F0] bg-white flex items-center justify-between gap-2 hover:border-[#C3D9FF] transition shadow-sm">
                              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                <div className="w-8 h-8 rounded-full bg-[#FDF2F8] border border-[#FCE7F3] flex items-center justify-center shrink-0"><ShoppingCart className="w-4 h-4 text-[#EC4899]" /></div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-bold text-[12px] truncate flex items-center gap-1.5">{v.productName} <span className="text-[10px] bg-[#EDF2FF] text-[#2563EB] px-1.5 py-0.5 rounded-full">x{v.quantity}</span> <span className="text-[10px] bg-[#1A202C] text-white px-1.5 py-0.5 rounded-full">{v.totalPrice} د.ل</span></div>
                                  <div className="text-[10px] text-[#718096] truncate">{v.customerName} • {v.paymentMethod} • {formatTripoli(v.date)} • وحدة {v.unitPrice} د.ل</div>
                                </div>
                              </div>
                              <button onClick={()=>requestDelete(async()=>{ await safeDelete("pharmacySales", s.id, `${v.productName} x${v.quantity}`); })} className="w-7 h-7 rounded-full bg-[#FEF2F2] border flex items-center justify-center shrink-0"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button>
                            </div>
                          );
                        })}
                        {filteredPharmacySales.length===0 && <div className="text-center py-10 text-[12px] text-gray-400 font-bold bg-[#F7FAFF] rounded-2xl border border-dashed border-[#E2E8F0]">لا توجد مبيعات - المحاسبة منفصلة عن العيادة</div>}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeNav==="reports" && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-[20px] font-extrabold flex items-center gap-2"><BarChart3 className="w-5 h-5 text-[#2563EB]" /> التقارير <span className="text-[10px] bg-[#EDF2FF] border border-[#C3D9FF] text-[#2563EB] px-2 py-0.5 rounded-full">يومي / شهري / دكتور</span></h2>
                    <div className="flex items-center gap-2">
                      <select value={reportRange} onChange={e=>setReportRange(e.target.value as any)} className="h-9 rounded-full border border-[#E2E8F0] bg-white px-3 text-[12px] font-bold outline-none">
                        <option value="today">اليوم</option><option value="month">هذا الشهر</option><option value="all">الكل</option>
                      </select>
                      <select value={reportDoctor} onChange={e=>setReportDoctor(e.target.value)} className="h-9 rounded-full border border-[#E2E8F0] bg-white px-3 text-[12px] font-bold outline-none">
                        <option value="الكل">كل الدكاترة</option>{doctors.map(d=><option key={d.id} value={d.id}>{d.value.name}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-[#2563EB] rounded-[20px] p-4 text-white shadow-[0_10px_30px_rgba(37,99,235,0.25)]"><div className="text-[11px] font-bold opacity-80">إيراد العيادة</div><div className="text-[20px] font-extrabold mt-2 leading-none">{revenueToday} <span className="text-[12px] font-medium opacity-80">د.ل</span></div><div className="text-[10px] mt-2 opacity-80">{reportPayments.length} دفعة</div></div>
                    <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-sm"><div className="text-[11px] font-bold text-[#718096]">إيراد الصيدلية</div><div className="text-[20px] font-extrabold mt-2 leading-none text-[#EC4899]">{revenuePharmacyToday} <span className="text-[12px]">د.ل</span></div><div className="text-[10px] mt-2 text-[#718096]">{reportPharmacy.length} عملية بيع</div></div>
                    <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-sm"><div className="text-[11px] font-bold text-[#718096]">عدد العلاجات</div><div className="text-[20px] font-extrabold mt-2 leading-none text-[#1A202C]">{reportTreatments.length}</div><div className="text-[10px] mt-2 text-[#718096]">علاج منفذ</div></div>
                    <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-sm"><div className="text-[11px] font-bold text-[#718096]">إجمالي</div><div className="text-[20px] font-extrabold mt-2 leading-none text-[#1A202C]">{revenueToday+revenuePharmacyToday} د.ل</div><div className="text-[10px] mt-2 text-[#718096]">عيادة + صيدلية</div></div>
                  </div>

                  <div className="grid grid-cols-12 gap-5">
                    <div className="col-span-12 md:col-span-5 bg-white rounded-[20px] border border-[#E2E8F0] p-5 shadow-sm"><div className="flex items-center justify-between mb-4"><h3 className="font-bold text-[14px]">توزيع طرق الدفع</h3><div className="w-7 h-7 rounded-full bg-[#EDF2FF] flex items-center justify-center"><PieIcon className="w-4 h-4 text-[#2563EB]" /></div></div><div className="h-[170px]">{chartData.length>0?(<ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={chartData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={72} paddingAngle={3}>{chartData.map((e,i)=><Cell key={i} fill={e.color} />)}</Pie><Tooltip contentStyle={{borderRadius:12,border:"1px solid #E2E8F0",fontSize:12}} /></PieChart></ResponsiveContainer>):(<div className="h-full flex items-center justify-center text-[13px] text-gray-400 font-bold">لا توجد مدفوعات</div>)}</div><div className="flex gap-2 mt-2 flex-wrap">{chartData.map(d=><div key={d.name} className="flex items-center gap-1.5 text-[11px] font-bold"><span className="w-2 h-2 rounded-full" style={{background:d.color}}></span>{d.name}: {d.value} د.ل</div>)}</div></div>
                    <div className="col-span-12 md:col-span-7 bg-white rounded-[20px] border border-[#E2E8F0] p-5 shadow-sm">
                      <h3 className="font-bold text-[14px] mb-3">تفاصيل الدفعات ({reportRange==="today"?"اليوم":reportRange==="month"?"الشهر":"الكل"})</h3>
                      <div className="space-y-2 max-h-[200px] overflow-auto">
                        {reportPayments.slice(0,20).map((p:any)=><div key={p.id} className="flex items-center justify-between p-2 rounded-xl bg-[#F7FAFF] border border-[#E2E8F0]"><div className="text-[11px] font-bold">{p.value.amount} د.ل - {p.value.method} - {patients.find(pp=>pp.id===p.value.patientId)?.value?.name || companyPatients.find(pp=>pp.id===p.value.patientId)?.value?.name || "غير معروف"}</div><div className="text-[10px] text-[#718096]">{formatTripoli(p.value.date)}</div></div>)}
                        {reportPayments.length===0&&<div className="text-[12px] text-gray-400 text-center py-6">لا يوجد</div>}
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-5 shadow-sm">
                    <h3 className="font-bold text-[14px] mb-3">مبيعات الصيدلية ({reportRange})</h3>
                    <div className="grid md:grid-cols-2 gap-2 max-h-[260px] overflow-auto">
                      {reportPharmacy.map((s:any)=><div key={s.id} className="flex items-center justify-between p-2 rounded-xl bg-[#FDF2F8] border border-[#FCE7F3]"><div className="text-[11px] font-bold">{s.value.productName} x{s.value.quantity} - {s.value.totalPrice} د.ل</div><div className="text-[10px] text-[#718096]">{formatTripoli(s.value.date)}</div></div>)}
                      {reportPharmacy.length===0&&<div className="text-[12px] text-gray-400 py-4">لا يوجد مبيعات</div>}
                    </div>
                  </div>
                </div>
              )}

              {activeNav==="accounting" && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-[20px] font-extrabold flex items-center gap-2 text-[#1A202C]"><span className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shadow"><Wallet className="w-5 h-5" /></span> الحسابات <span className="text-[11px] bg-[#2563EB] text-white px-2.5 py-1 rounded-full">محاسبة شاملة</span></h2>
                    <div className="text-[11px] text-[#718096] font-bold bg-white border border-[#E2E8F0] rounded-full px-3 py-1.5">الصافي = الإيراد - سحوبات - عجز</div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-[#2563EB] rounded-[20px] p-4 text-white shadow-[0_10px_30px_rgba(37,99,235,0.25)] relative overflow-hidden">
                      <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full bg-white/10" />
                      <div className="relative">
                        <div className="text-[11px] font-bold opacity-80 flex items-center gap-1.5"><DollarSign className="w-4 h-4" /> إجمالي الدخل</div>
                        <div className="text-[22px] font-extrabold mt-2 leading-none">{totalIncomeAll} <span className="text-[12px] opacity-80">د.ل</span></div>
                        <div className="text-[10px] mt-2 opacity-70 leading-[1.5]">عادي {totalIncomePatients} + شركات {totalIncomeCompanyPatients} + صيدلية {totalIncomePharmacy}</div>
                      </div>
                    </div>
                    <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 left-0 right-0 h-1 bg-[#F59E0B]" />
                      <div className="flex items-center justify-between"><div className="w-9 h-9 rounded-xl bg-[#FFFBEB] flex items-center justify-center"><Stethoscope className="w-4 h-4 text-[#D97706]" /></div><span className="text-[10px] bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] px-2 py-0.5 rounded-full font-bold">سحوبات</span></div>
                      <div className="text-[20px] font-extrabold mt-3 leading-none text-[#D97706]">{totalDoctorWithdrawals} <span className="text-[11px]">د.ل</span></div>
                      <div className="text-[11px] text-[#718096] font-bold mt-1">{doctorWithdrawals.length} عملية سحب</div>
                    </div>
                    <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 left-0 right-0 h-1 bg-[#EF4444]" />
                      <div className="flex items-center justify-between"><div className="w-9 h-9 rounded-xl bg-[#FEF2F2] flex items-center justify-center"><Building2 className="w-4 h-4 text-[#DC2626]" /></div><span className="text-[10px] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] px-2 py-0.5 rounded-full font-bold">عجز</span></div>
                      <div className="text-[20px] font-extrabold mt-3 leading-none text-[#DC2626]">{totalCompanyShortages} <span className="text-[11px]">د.ل</span></div>
                      <div className="text-[11px] text-[#718096] font-bold mt-1">{companyShortages.length} عجز شركة</div>
                    </div>
                    <div className="bg-[#1A202C] rounded-[20px] p-4 text-white shadow-sm relative overflow-hidden">
                      <div className="absolute -bottom-8 -right-8 w-28 h-28 rounded-full bg-[#2563EB]/20 blur-[2px]" />
                      <div className="relative">
                        <div className="text-[11px] font-bold opacity-70 flex items-center gap-1"><Wallet className="w-4 h-4" /> الصافي النهائي</div>
                        <div className={`text-[22px] font-extrabold mt-2 leading-none ${netAccounting<0?"text-[#FCA5A5]":"text-white"}`}>{netAccounting} <span className="text-[12px] opacity-70">د.ل</span></div>
                        <div className="text-[10px] mt-2 opacity-60">بعد خصم السحوبات والعجز</div>
                      </div>
                    </div>
                  </div>

                  <div className="grid lg:grid-cols-2 gap-5">
                    <div className="bg-white rounded-[20px] border border-[#2563EB]/15 p-5 shadow-[0_4px_20px_rgba(37,99,235,0.08)]">
                      <div className="flex items-center gap-2 mb-4"><div className="w-8 h-8 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center"><Stethoscope className="w-4 h-4 text-[#2563EB]" /></div><h3 className="font-bold text-[14px]">إضافة سحب دكتور</h3><span className="text-[10px] bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] px-2 py-0.5 rounded-full font-bold">يخصم من الإيراد</span></div>
                      <div className="space-y-3">
                        <select value={doctorWithdrawalForm.doctorId} onChange={e=>setDoctorWithdrawalForm(p=>({...p,doctorId:e.target.value}))} className="w-full h-11 rounded-2xl border border-[#E2E8F0] bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]">
                          <option value="">اختر الدكتور</option>
                          {doctors.map(d=><option key={d.id} value={d.id}>{d.value.name}</option>)}
                        </select>
                        <div className="grid grid-cols-2 gap-2">
                          <input type="number" value={doctorWithdrawalForm.amount||""} onChange={e=>setDoctorWithdrawalForm(p=>({...p,amount:Number(e.target.value)}))} placeholder="المبلغ د.ل" className="h-11 rounded-2xl border border-[#E2E8F0] bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                          <input value={doctorWithdrawalForm.reason} onChange={e=>setDoctorWithdrawalForm(p=>({...p,reason:e.target.value}))} placeholder="السبب - مرتب، سلفة..." className="h-11 rounded-2xl border border-[#E2E8F0] bg-white px-4 text-[12px] font-bold outline-none focus:border-[#2563EB]" />
                        </div>
                        <button onClick={addDoctorWithdrawal} className="w-full h-11 rounded-full bg-[#2563EB] text-white text-[13px] font-bold flex items-center justify-center gap-1.5 shadow"><Banknote className="w-4 h-4" /> تسجيل سحب الدكتور</button>
                      </div>
                      <div className="mt-5">
                        <h4 className="font-bold text-[12px] mb-2 flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[#2563EB]" /> سجل سحوبات الدكاترة ({doctorWithdrawals.length})</h4>
                        <div className="space-y-2 max-h-[280px] overflow-auto pr-1">
                          {doctorWithdrawals.slice().sort((a,b)=>new Date(b.value.date).getTime()-new Date(a.value.date).getTime()).map(w=>{
                            const v=w.value;
                            return (
                              <div key={w.id} className="flex items-center justify-between p-3 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] shadow-sm">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-full bg-white border border-[#FDE68A] flex items-center justify-center"><Stethoscope className="w-4 h-4 text-[#D97706]" /></div>
                                  <div>
                                    <div className="font-bold text-[12px]">{v.doctorName} - {v.amount} د.ل</div>
                                    <div className="text-[10px] text-[#92400E]">{v.reason} • {formatTripoli(v.date)}</div>
                                  </div>
                                </div>
                                <button onClick={()=>requestDelete(async()=>{ await safeDelete("doctorWithdrawals", w.id, `${v.doctorName} ${v.amount}`); })} className="w-7 h-7 rounded-full bg-white border border-[#FECACA] flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button>
                              </div>
                            );
                          })}
                          {doctorWithdrawals.length===0&&<div className="text-center py-6 text-[12px] text-gray-400 font-bold bg-[#F7FAFF] rounded-2xl border border-dashed">لا يوجد سحوبات</div>}
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-[20px] border border-[#EF4444]/15 p-5 shadow-[0_4px_20px_rgba(239,68,68,0.08)]">
                      <div className="flex items-center gap-2 mb-4"><div className="w-8 h-8 rounded-full bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center"><Building2 className="w-4 h-4 text-[#DC2626]" /></div><h3 className="font-bold text-[14px]">سحب شركات</h3><span className="text-[10px] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] px-2 py-0.5 rounded-full font-bold">يخصم من الإيراد</span></div>
                      <div className="space-y-3">
                        <select value={companyShortageForm.companyId} onChange={e=>setCompanyShortageForm(p=>({...p,companyId:e.target.value}))} className="w-full h-11 rounded-2xl border border-[#E2E8F0] bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]">
                          <option value="">اختر الشركة</option>
                          {companies.map(c=><option key={c.id} value={c.id}>{c.value.name}</option>)}
                        </select>
                        {companies.length===0&&<div className="text-[11px] text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-2.5 font-bold">لا توجد شركات - أضف الشركات من الإعدادات أولاً</div>}
                        <div className="grid grid-cols-2 gap-2">
                          <input type="number" value={companyShortageForm.amount||""} onChange={e=>setCompanyShortageForm(p=>({...p,amount:Number(e.target.value)}))} placeholder="المبلغ د.ل" className="h-11 rounded-2xl border border-[#E2E8F0] bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                          <input value={companyShortageForm.reason} onChange={e=>setCompanyShortageForm(p=>({...p,reason:e.target.value}))} placeholder="السبب - خصم، عجز..." className="h-11 rounded-2xl border border-[#E2E8F0] bg-white px-4 text-[12px] font-bold outline-none focus:border-[#2563EB]" />
                        </div>
                        <button onClick={addCompanyShortage} className="w-full h-11 rounded-full bg-[#DC2626] text-white text-[13px] font-bold flex items-center justify-center gap-1.5 shadow"><AlertTriangle className="w-4 h-4" /> تسجيل سحب الشركات</button>
                      </div>
                      <div className="mt-5">
                        <h4 className="font-bold text-[12px] mb-2 flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[#DC2626]" /> سجل سحب الشركات</h4>
                        <div className="space-y-2 max-h-[280px] overflow-auto pr-1">
                          {companyShortages.slice().sort((a,b)=>new Date(b.value.date).getTime()-new Date(a.value.date).getTime()).map(c=>{
                            const v=c.value;
                            return (
                              <div key={c.id} className="flex items-center justify-between p-3 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] shadow-sm">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-full bg-white border border-[#FECACA] flex items-center justify-center"><Building2 className="w-4 h-4 text-[#DC2626]" /></div>
                                  <div>
                                    <div className="font-bold text-[12px]">{v.companyName} - {v.amount} د.ل</div>
                                    <div className="text-[10px] text-[#991B1B]">{v.reason} • {formatTripoli(v.date)}</div>
                                  </div>
                                </div>
                                <button onClick={()=>requestDelete(async()=>{ await safeDelete("companyShortages", c.id, `${v.companyName} ${v.amount}`); })} className="w-7 h-7 rounded-full bg-white border border-[#FECACA] flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button>
                              </div>
                            );
                          })}
                          {companyShortages.length===0&&<div className="text-center py-6 text-[12px] text-gray-400 font-bold bg-[#F7FAFF] rounded-2xl border border-dashed">لا يوجد عجز</div>}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeNav==="settings"&&(
                <div className="space-y-6">
                  <h2 className="text-[20px] font-extrabold flex items-center gap-2 text-[#1A202C]"><Settings2 className="w-5 h-5 text-[#2563EB]" /> الإعدادات</h2>

                  <div className="bg-white rounded-[20px] border border-[#2563EB]/20 p-5 shadow-[0_4px_20px_rgba(37,99,235,0.08)]">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <h3 className="font-bold text-[15px] flex items-center gap-2"><span className="w-8 h-8 rounded-full bg-[#2563EB] text-white flex items-center justify-center"><Building className="w-4 h-4" /></span> إدارة الشركات - للحسابات <span className="text-[11px] bg-[#2563EB] text-white px-2.5 py-0.5 rounded-full">{companies.length} شركة</span></h3>
                      <div className="text-[11px] text-[#718096] font-bold">تستخدم في صفحة الحسابات لحساب عجز الشركات</div>
                    </div>
                    <div className="grid md:grid-cols-3 gap-3 mb-4">
                      <input value={companyForm.name} onChange={e=>setCompanyForm(p=>({...p,name:e.target.value}))} placeholder="اسم الشركة - مثال: شركة النفط" className="h-11 rounded-2xl border border-[#E2E8F0] bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                      <input value={companyForm.phone} onChange={e=>setCompanyForm(p=>({...p,phone:e.target.value}))} placeholder="هاتف الشركة" className="h-11 rounded-2xl border border-[#E2E8F0] bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                      <button onClick={saveCompany} className="h-11 rounded-full bg-[#2563EB] text-white text-[13px] font-bold flex items-center justify-center gap-1.5 shadow"><Plus className="w-4 h-4" /> إضافة شركة</button>
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[300px] overflow-auto pr-1">
                      {companies.map(c=>{
                        const v=c.value;
                        return (
                          <div key={c.id} className="bg-[#F7FAFF] border border-[#E2E8F0] rounded-[14px] p-3 flex items-center justify-between gap-2 shadow-sm">
                            <div className="flex items-center gap-2.5">
                              <div className="w-9 h-9 rounded-[10px] bg-white border border-[#E2E8F0] flex items-center justify-center"><Building2 className="w-4 h-4 text-[#2563EB]" /></div>
                              <div>
                                <div className="font-bold text-[12px]">{v.name}</div>
                                <div className="text-[10px] text-[#718096]">{v.phone||"بدون هاتف"} • {new Date(v.createdAt).toLocaleDateString("ar-LY")}</div>
                              </div>
                            </div>
                            <button onClick={()=>requestDelete(async()=>{ await safeDelete("companies", c.id, v.name); })} className="w-7 h-7 rounded-full bg-[#FEF2F2] border flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button>
                          </div>
                        );
                      })}
                      {companies.length===0&&<div className="col-span-full text-center py-8 text-[12px] text-gray-400 font-bold bg-white rounded-2xl border border-dashed">لا توجد شركات - أضف أول شركة للحسابات</div>}
                    </div>
                  </div>

                  <div className="grid lg:grid-cols-3 gap-5">
                    <div className="lg:col-span-2 bg-white rounded-[20px] border border-[#E2E8F0] p-5 shadow-sm">
                      <div className="flex items-center gap-2 mb-4"><div className="w-8 h-8 rounded-full bg-[#EDF2FF] flex items-center justify-center"><Smartphone className="w-4 h-4 text-[#2563EB]" /></div><div><h3 className="font-bold text-[14px]">رقم هاتف الإدارة</h3><p className="text-[11px] text-[#718096]">للتواصل فقط، ولا يُستخدم لاستعادة رمز PIN</p></div></div>
                      <div className="space-y-3">
                        <div className="p-2.5 rounded-xl bg-[#F7FAFF] border border-[#E2E8F0] flex items-center justify-between"><div className="text-[11px] text-[#718096] font-bold">المسجل حالياً</div><div className="text-[12px] font-bold font-mono px-2.5 py-1 rounded-full bg-white border border-[#E2E8F0]">{storedAdminPhone || "— لم يسجل —"}</div></div>
                        <input value={adminPhoneForm} onChange={e=>setAdminPhoneForm(e.target.value)} placeholder="0912345678" className="w-full h-11 rounded-full border border-[#E2E8F0] bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                        <button onClick={handleSaveAdminPhone} className="w-full h-11 rounded-full bg-[#2563EB] text-white text-[12px] font-bold flex items-center justify-center gap-1.5"><Phone className="w-4 h-4" /> حفظ رقم الهاتف</button>
                      </div>
                    </div>
                    <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-5 shadow-sm">
                      <div className="flex items-center gap-2 mb-2"><div className="w-7 h-7 rounded-full bg-[#EDF2FF] flex items-center justify-center"><ShieldAlert className="w-4 h-4 text-[#2563EB]" /></div><h3 className="font-bold text-[13px]">معلومات النظام الكامل</h3></div>
                      <div className="space-y-2 text-[11px] leading-[1.7] font-medium text-[#4A5568]">
                        <div className="p-2.5 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#1E40AF]"><b>الحسابات:</b> إجمالي {totalIncomeAll} • سحوبات {totalDoctorWithdrawals} • عجز {totalCompanyShortages} • صافي {netAccounting}</div>
                        <div className="p-2.5 rounded-xl bg-[#FDF2F8] border border-[#FCE7F3] text-[#9D174D]"><b>الصيدلية:</b> محاسبة مستقلة • {pharmacyProducts.length} منتج</div>
                        <div className="p-2.5 rounded-xl bg-[#EDF2FF] border border-[#C3D9FF] text-[#2563EB]"><b>العيادة:</b> {treatmentTypes.length} علاج عادي • {companyCatalog.length} علاج شركات</div>
                      </div>
                    </div>
                  </div>

                  <div className="grid lg:grid-cols-2 gap-5">
                    <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-5 shadow-sm">
                      {currentUser?.role==="admin" ? (
                        <>
                          <div className="flex items-center gap-2 mb-4"><div className="w-8 h-8 rounded-full bg-[#EDF2FF] flex items-center justify-center"><Users className="w-4 h-4 text-[#2563EB]" /></div><div><h3 className="font-bold text-[14px]">إدارة المستخدمين</h3><p className="text-[10px] text-[#718096]">تُخزن رموز PIN مشفّرة ولا تظهر في القائمة</p></div></div>
                          <div className="grid sm:grid-cols-2 gap-2 mb-4">
                            <input value={newUserForm.username} onChange={e=>setNewUserForm(p=>({...p,username:e.target.value.replace(/[^a-zA-Z0-9._-]/g,"").slice(0,30)}))} placeholder="اسم المستخدم" autoComplete="off" className="h-10 rounded-xl border border-[#E2E8F0] px-3 text-[12px] outline-none focus:border-[#2563EB]" />
                            <input value={newUserForm.pin} onChange={e=>setNewUserForm(p=>({...p,pin:e.target.value.replace(/\D/g,"").slice(0,4)}))} placeholder="PIN من 4 أرقام" type="password" inputMode="numeric" maxLength={4} autoComplete="new-password" className="h-10 rounded-xl border border-[#E2E8F0] px-3 text-center text-[14px] tracking-[0.4em] outline-none focus:border-[#2563EB]" />
                            <select value={newUserForm.role} onChange={e=>setNewUserForm(p=>({...p,role:e.target.value}))} className="h-10 rounded-xl border border-[#E2E8F0] bg-white px-3 text-[12px] outline-none focus:border-[#2563EB]">
                              <option value="reception">استقبال</option>
                              <option value="admin">مدير</option>
                            </select>
                            <button onClick={addUser} className="h-10 rounded-full bg-[#2563EB] text-[12px] font-bold text-white"><Plus className="inline h-4 w-4 ml-1" /> إضافة مستخدم</button>
                          </div>
                          <div className="max-h-[250px] space-y-2 overflow-auto">
                            {usersLoading ? <div className="py-4 text-center text-[12px] text-gray-400">جاري تحميل المستخدمين...</div> : userList.map(user=>(
                              <div key={user.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F7FAFF] p-2.5">
                                <div><div className="text-[12px] font-bold">{user.username}</div><div className="text-[10px] text-[#718096]">{user.role==="admin"?"مدير":"استقبال"}{user.must_change_pin?" • يتطلب تغيير PIN":""}</div></div>
                                <button onClick={()=>removeUser(user)} disabled={user.id===currentUser.id} title={user.id===currentUser.id?"لا يمكن حذف الحساب الحالي":"حذف المستخدم"} className="grid h-8 w-8 place-items-center rounded-full bg-[#FEF2F2] text-[#EF4444] disabled:cursor-not-allowed disabled:opacity-40"><Trash2 className="h-3.5 w-3.5" /></button>
                              </div>
                            ))}
                          </div>
                        </>
                      ) : (
                        <div className="text-[12px] leading-6 text-[#718096]">إدارة المستخدمين متاحة لحساب المدير فقط.</div>
                      )}
                    </div>
                    <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-5 shadow-sm">
                      <div className="flex items-center gap-2 mb-4"><div className="w-8 h-8 rounded-full bg-[#FEF2F2] flex items-center justify-center"><ShieldAlert className="w-4 h-4 text-[#EF4444]" /></div><div><h3 className="font-bold text-[14px]">تغيير كود الحذف</h3></div></div>
                      <div className="space-y-3">
                        <div className="relative"><label className="text-[11px] font-bold mb-1 block">الحالي</label><input value={changeDeleteForm.current} onChange={e=>setChangeDeleteForm(p=>({...p,current:e.target.value}))} type={showCurrentDelete?"text":"password"} placeholder="الحالي" className="w-full h-10 rounded-full border bg-white px-4 pr-10 text-[13px] font-bold outline-none focus:border-[#EF4444]" /><button type="button" onClick={()=>setShowCurrentDelete(!showCurrentDelete)} className="absolute left-3 top-[26px] w-6 h-6 rounded-full bg-[#FEF2F2] flex items-center justify-center">{showCurrentDelete?<EyeOff className="w-3 h-3"/>:<Eye className="w-3 h-3"/>}</button></div>
                        <div><label className="text-[11px] font-bold mb-1 block">الجديد</label><div className="relative"><input value={changeDeleteForm.newCode} onChange={e=>setChangeDeleteForm(p=>({...p,newCode:e.target.value}))} type={showNewDelete?"text":"password"} placeholder="الجديد (4+)" className="w-full h-10 rounded-full border bg-white px-4 pr-10 text-[13px] font-bold outline-none focus:border-[#EF4444]" /><button type="button" onClick={()=>setShowNewDelete(!showNewDelete)} className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#FEF2F2] flex items-center justify-center">{showNewDelete?<EyeOff className="w-3 h-3"/>:<Eye className="w-3 h-3"/>}</button></div></div>
                        <div><label className="text-[11px] font-bold mb-1 block">تأكيد</label><input value={changeDeleteForm.confirm} onChange={e=>setChangeDeleteForm(p=>({...p,confirm:e.target.value}))} type={showNewDelete?"text":"password"} placeholder="تأكيد" className="w-full h-10 rounded-full border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#EF4444]" /></div>
                        <button onClick={handleChangeDeleteCode} className="w-full h-10 rounded-full bg-[#EF4444] text-white text-[12px] font-bold flex items-center justify-center gap-1.5"><ShieldAlert className="w-4 h-4" /> حفظ كود الحذف</button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-[20px] border border-[#2563EB]/15 p-5 shadow-[0_4px_20px_rgba(37,99,235,0.08)]">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <h3 className="font-bold text-[15px] flex items-center gap-2 text-[#1A202C]"><span className="w-8 h-8 rounded-full bg-[#2563EB] text-white flex items-center justify-center"><Stethoscope className="w-4 h-4" /></span> علاجات المرضى العاديين</h3>
                      <div className="flex flex-wrap gap-2 items-center">
                        <input value={regularSettingsSearch} onChange={e=>setRegularSettingsSearch(e.target.value)} placeholder="بحث..." className="h-9 rounded-full border border-[#E2E8F0] bg-white px-4 text-[12px] font-bold outline-none w-[180px] focus:border-[#2563EB]" />
                        <input value={newTreatmentType.name} onChange={e=>setNewTreatmentType(p=>({...p,name:e.target.value}))} placeholder="علاج جديد" className="h-9 rounded-full border border-[#E2E8F0] bg-white px-3 text-[11px] font-bold outline-none w-[140px] focus:border-[#2563EB]" />
                        <input value={newTreatmentType.defaultPrice} onChange={e=>setNewTreatmentType(p=>({...p,defaultPrice:Number(e.target.value)}))} type="number" placeholder="السعر" className="h-9 w-[90px] rounded-full border border-[#E2E8F0] bg-white px-3 text-[11px] font-bold outline-none" />
                        <button onClick={saveNewRegularType} className="h-9 px-4 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center gap-1 shadow"><Plus className="w-3 h-3" /> إضافة عادي</button>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[420px] overflow-auto pr-1">
                      {filteredRegularSettings.map(tt=>(
                        <div key={tt.id} className="group relative bg-[#F7FAFF] border border-[#E2E8F0] rounded-[16px] p-3.5 shadow-sm hover:shadow-md hover:border-[#2563EB]/30 transition-all">
                          <div className="absolute top-0 left-0 right-0 h-0.5 bg-[#2563EB]" />
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex gap-2.5">
                              <div className="w-9 h-9 rounded-[10px] bg-white border border-[#E2E8F0] flex items-center justify-center shadow-sm"><Stethoscope className="w-4 h-4 text-[#2563EB]" /></div>
                              <div className="flex-1 min-w-0">
                                {editingTreatmentType?.id===tt.id ? (
                                  <div className="space-y-2">
                                    <input value={editingTreatmentType.value.name} onChange={e=>setEditingTreatmentType((prev:any)=>({...prev,value:{...prev.value,name:e.target.value}}))} className="w-full h-7 rounded-full border bg-white px-2.5 text-[12px] font-bold" />
                                    <input type="number" value={editingTreatmentType.value.defaultPrice} onChange={e=>setEditingTreatmentType((prev:any)=>({...prev,value:{...prev.value,defaultPrice:Number(e.target.value)}}))} className="w-full h-7 rounded-full border bg-white px-2.5 text-[12px] font-bold" />
                                    <div className="flex gap-1"><button onClick={saveEditedRegularType} className="flex-1 h-6 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center gap-1"><Save className="w-3 h-3" /> حفظ</button><button onClick={()=>setEditingTreatmentType(null)} className="flex-1 h-6 rounded-full bg-[#F1F5F9] border text-[10px] font-bold">إلغاء</button></div>
                                  </div>
                                ) : (
                                  <>
                                    <div className="font-bold text-[12px] leading-[1.3] line-clamp-2">{tt.value.name}</div>
                                    <div className="text-[11px] text-[#4A5568] font-bold mt-1 flex items-center gap-1"><DollarSign className="w-3 h-3 text-[#2563EB]" /> {tt.value.defaultPrice} د.ل</div>
                                  </>
                                )}
                              </div>
                            </div>
                            {editingTreatmentType?.id!==tt.id && (
                              <div className="flex gap-1"><button onClick={()=>setEditingTreatmentType(tt)} className="w-7 h-7 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center hover:border-[#2563EB]/30"><Edit3 className="w-3 h-3 text-[#2563EB]" /></button><button onClick={()=>requestDelete(async()=>{ await safeDelete("treatmentTypes", tt.id, tt.value.name); })} className="w-7 h-7 rounded-full bg-[#FEF2F2] border flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button></div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white rounded-[20px] border border-[#2563EB]/15 p-5 shadow-[0_4px_20px_rgba(37,99,235,0.08)]">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <h3 className="font-bold text-[15px] flex items-center gap-2 text-[#1A202C]"><span className="w-8 h-8 rounded-full bg-[#2563EB] text-white flex items-center justify-center"><Tag className="w-4 h-4" /></span> علاجات الشركات (تسعيرة منفصلة) <span className="text-[11px] bg-[#2563EB] text-white px-2.5 py-0.5 rounded-full">{filteredCatalogForSettings.length}/{companyCatalog.length}</span></h3>
                      <div className="flex items-center gap-2">
                        <input value={companySettingsSearch} onChange={e=>setCompanySettingsSearch(e.target.value)} placeholder="بحث..." className="h-9 rounded-full border border-[#E2E8F0] bg-white px-4 text-[12px] font-bold outline-none w-[200px] focus:border-[#2563EB]" />
                        <button onClick={()=>openCatalogModal()} className="h-9 px-3 rounded-full bg-[#1A202C] text-white text-[11px] font-bold flex items-center gap-1"><Plus className="w-3 h-3" /> إضافة شركة</button>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[420px] overflow-auto pr-1">
                      {filteredCatalogForSettings.map(item=>{
                        const v=item.value; const isEditing = editingCompanyItem?.id===item.id;
                        return (
                          <div key={item.id} className="bg-[#F7FAFF] border border-[#E2E8F0] rounded-[14px] p-3 shadow-sm hover:shadow-md transition relative overflow-hidden">
                            <div className="absolute top-0 left-0 right-0 h-0.5 bg-[#2563EB]" />
                            {isEditing ? (
                              <div className="space-y-2">
                                <input value={editingCompanyItem.value.name} onChange={e=>setEditingCompanyItem((prev:any)=>({...prev,value:{...prev.value,name:e.target.value}}))} className="w-full h-8 rounded-full border bg-white px-3 text-[12px] font-bold" />
                                <div className="flex gap-2"><input type="number" value={editingCompanyItem.value.price} onChange={e=>setEditingCompanyItem((prev:any)=>({...prev,value:{...prev.value,price:Number(e.target.value)}}))} className="flex-1 h-8 rounded-full border bg-white px-3 text-[12px] font-bold" /><span className="text-[11px] font-bold self-center">د.ل</span></div>
                                <div className="flex gap-1"><button onClick={async()=>{ try{ const upd=await replaceCol("companyCatalog",item.id,{...editingCompanyItem.value, updatedAt: isoNow()}); setCompanyCatalog(prev=>prev.map(x=>x.id===item.id?upd:x)); setEditingCompanyItem(null); setToast("تم التعديل ✓"); }catch(e:any){ setToast(e.message); } }} className="flex-1 h-7 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center justify-center gap-1"><Save className="w-3 h-3" /> حفظ</button><button onClick={()=>setEditingCompanyItem(null)} className="flex-1 h-7 rounded-full bg-white border text-[11px] font-bold">إلغاء</button></div>
                              </div>
                            ) : (
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0"><div className="font-bold text-[12px] leading-[1.3] line-clamp-2 text-[#1A202C]">{v.name}</div><div className="mt-1.5 flex items-center gap-2"><span className="h-6 px-2.5 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center gap-1"><DollarSign className="w-3 h-3" /> {v.price} د.ل</span></div></div>
                                <div className="flex gap-1 shrink-0"><button onClick={()=>setEditingCompanyItem(item)} className="w-6 h-6 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center"><Edit3 className="w-3 h-3 text-[#2563EB]" /></button><button onClick={()=>requestDelete(async()=>{ await safeDelete("companyCatalog", item.id, v.name); })} className="w-6 h-6 rounded-full bg-[#FEF2F2] border flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button></div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-white rounded-[20px] border border-[#2563EB]/15 p-5 shadow-[0_4px_20px_rgba(37,99,235,0.08)]">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <h3 className="font-bold text-[15px] flex items-center gap-2 text-[#1A202C]"><span className="w-8 h-8 rounded-full bg-[#EC4899] text-white flex items-center justify-center"><ShoppingCart className="w-4 h-4" /></span> منتجات الصيدلية / المتجر <span className="text-[11px] bg-[#FDF2F8] border border-[#FCE7F3] text-[#EC4899] px-2.5 py-0.5 rounded-full">{filteredPharmacyForSettings.length}/{pharmacyProducts.length} منتج - محاسبة مستقلة</span></h3>
                      <div className="flex items-center gap-2">
                        <input value={pharmacySettingsSearch} onChange={e=>setPharmacySettingsSearch(e.target.value)} placeholder="بحث: معجون، مسكن..." className="h-9 rounded-full border border-[#E2E8F0] bg-white px-4 text-[12px] font-bold outline-none w-[200px] focus:border-[#EC4899]" />
                        <button onClick={()=>openPharmacyProductModal()} className="h-9 px-3 rounded-full bg-[#EC4899] text-white text-[11px] font-bold flex items-center gap-1"><Plus className="w-3 h-3" /> إضافة منتج</button>
                      </div>
                    </div>
                    <div className="bg-[#FDF2F8] border border-[#FCE7F3] rounded-xl p-3.5 flex items-start gap-2.5 mb-4">
                      <div className="w-8 h-8 rounded-full bg-white border border-[#FCE7F3] flex items-center justify-center shrink-0"><SearchCheck className="w-4 h-4 text-[#EC4899]" /></div>
                      <div className="text-[11px] leading-[1.7] text-[#9D174D]"><span className="font-bold text-[#EC4899]">إدارة الصيدلية - منفصلة تماماً:</span> أضف اسم المنتج + السعر + الكمية + التصنيف. البيع يخصم من المخزون تلقائياً. المحاسبة مستقلة عن العيادة.</div>
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[420px] overflow-auto pr-1">
                      {filteredPharmacyForSettings.map(item=>{
                        const v=item.value; const low=v.quantity<=5;
                        return (
                          <div key={item.id} className={`bg-[#F7FAFF] border rounded-[14px] p-3 shadow-sm hover:shadow-md transition group relative overflow-hidden ${low ? "border-[#FECACA] bg-[#FEF2F2]" : "border-[#E2E8F0]"}`}>
                            <div className={`absolute top-0 left-0 right-0 h-0.5 ${low ? "bg-[#EF4444]" : "bg-[#EC4899]"}`} />
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="font-bold text-[12px] leading-[1.3] line-clamp-2 text-[#1A202C] flex items-center gap-1">{v.name} {low && <span className="text-[8px] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] px-1 py-0.5 rounded-full">قليل!</span>}</div>
                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                  <span className="h-6 px-2.5 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center gap-1"><DollarSign className="w-3 h-3" /> {v.price} د.ل</span>
                                  <span className={`h-6 px-2 rounded-full text-[10px] font-bold border flex items-center gap-1 ${low ? "bg-white border-[#FECACA] text-[#DC2626]" : "bg-white border-[#E2E8F0] text-[#4A5568]"}`}><Boxes className="w-3 h-3" /> {v.quantity} متاح</span>
                                  <span className="text-[9px] bg-white border border-[#E2E8F0] px-1.5 py-0.5 rounded-full">{v.category}</span>
                                </div>
                                <div className="text-[10px] text-[#718096] mt-1 truncate">{v.description||"بدون وصف"}</div>
                              </div>
                              <div className="flex flex-col gap-1 shrink-0">
                                <button onClick={()=>openPharmacyProductModal(item)} className="w-6 h-6 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center hover:border-[#2563EB]"><Edit3 className="w-3 h-3 text-[#2563EB]" /></button>
                                <button onClick={()=>requestDelete(async()=>{ await safeDelete("pharmacyProducts", item.id, v.name); })} className="w-6 h-6 rounded-full bg-white border border-[#FECACA] flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {filteredPharmacyForSettings.length===0&&<div className="text-center py-10 text-[13px] text-gray-400 font-bold">لا يوجد منتجات - أضف أول منتج صيدلية</div>}
                  </div>
                </div>
              )}

              {activeNav==="backup"&&(
                <div className="space-y-5">
                  <h2 className="text-[20px] font-extrabold flex items-center gap-2"><Database className="w-5 h-5 text-[#2563EB]" /> النسخ الاحتياطي</h2>
                  <div className="grid lg:grid-cols-2 gap-5">
                    <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-5 shadow-sm">
                      <h3 className="font-bold text-[15px] mb-4 flex items-center gap-2"><Database className="w-5 h-5 text-[#2563EB]" /> حفظ البيانات</h3>
                      <div className="p-3 rounded-xl bg-[#F7FAFF] border border-[#E2E8F0] text-[12px] mb-4 leading-[1.7]">آخر حفظ: {lastBackup} • {patients.length+companyPatients.length} مريض • {pharmacyProducts.length} منتج صيدلية • {companies.length} شركة</div>
                      <button onClick={handleCloudBackup} className="w-full h-12 rounded-2xl bg-[#2563EB] text-white font-bold text-[13px] flex items-center justify-center gap-2 shadow"><Save className="w-4 h-4" /> تأكيد حفظ البيانات</button>
                      <div className="mt-3 text-[11px] text-[#718096]">البيانات تُحفظ تلقائيًا على هذا الجهاز والمتصفح. حمّل نسخة JSON للاحتفاظ بنسخة خارج الجهاز.</div>
                    </div>
                    <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-5 shadow-sm">
                      <h3 className="font-bold text-[15px] mb-4 flex items-center gap-2"><FileDown className="w-5 h-5 text-[#2563EB]" /> تصدير واستيراد</h3>
                      <div className="space-y-3">
                        <button onClick={handleDownloadBackup} className="w-full h-12 rounded-2xl bg-[#1A202C] text-white font-bold text-[13px] flex items-center justify-center gap-2"><FileText className="w-4 h-4" /> تحميل نسخة JSON كاملة</button>
                        <button onClick={handleDownloadExcel} className="w-full h-12 rounded-2xl bg-[#10B981] text-white font-bold text-[13px] flex items-center justify-center gap-2"><FileSpreadsheet className="w-4 h-4" /> تحميل ملف Excel (CSV) - تقارير</button>
                        <label className="w-full h-12 rounded-2xl bg-[#F7FAFF] border border-[#E2E8F0] text-[13px] font-bold flex items-center justify-center gap-2 cursor-pointer hover:bg-[#EDF2FF] transition"><UploadCloud className="w-4 h-4 text-[#2563EB]" /> استعادة من ملف JSON<input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleRestore} /></label>
                      </div>
                      <div className="mt-4 p-3 rounded-xl bg-[#FDF2F8] border border-[#FCE7F3] text-[11px] text-[#9D174D] leading-[1.7]"><b>Excel:</b> الملف يفتح في Excel ويحتوي على جميع المرضى، العلاجات، الدفعات، ومبيعات الصيدلية والسحوبات والعجز مع محاسبة شاملة.</div>
                    </div>
                  </div>

                  <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-5 shadow-sm">
                    <h3 className="font-bold text-[14px] mb-3 flex items-center gap-2"><ScrollText className="w-4 h-4 text-[#2563EB]" /> سجل النشاطات - كامل</h3>
                    <div className="space-y-2 max-h-[360px] overflow-auto">
                      {activities.slice(0,50).map(a=>{
                        const v=a.value;
                        return (
                          <div key={a.id} className="flex gap-2.5 p-3 rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#C3D9FF] transition shadow-sm">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 border bg-[#F7FAFF] border-[#E2E8F0]"><Clock className="w-4 h-4 text-[#2563EB]" /></div>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5"><span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${v.entity==="الصيدلية" || v.entity==="الحسابات" ? "bg-[#EFF6FF] border-[#DBEAFE] text-[#2563EB]" : "bg-[#F7FAFF] border-[#E2E8F0]"}`}>{v.action}</span><span className="text-[12px] font-bold">{v.entityName}</span></div>
                              <div className="text-[11px] text-[#718096] mt-1 leading-[1.6]">{v.details}</div>
                              <div className="text-[10px] text-gray-400 mt-1 font-bold flex items-center gap-1.5"><span>{formatTripoli(v.timestamp)}</span><span className="w-1 h-1 rounded-full bg-[#C3D9FF]"></span><span>{v.user||"الإدارة"}</span></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {activeNav==="receipt"&&(
                <div className="space-y-4" dir="rtl">
                  <style>{`
                    @media print {
                      body * { visibility: hidden !important; }
                      #receipt-print-area, #receipt-print-area * { visibility: visible !important; }
                      #receipt-print-area { position: absolute !important; left: 0 !important; top: 0 !important; width: 100% !important; margin: 0 !important; padding: 16px !important; box-shadow: none !important; border: none !important; background: white !important; }
                      .no-print { display: none !important; }
                      @page { margin: 12mm; size: A4; }
                    }
                  `}</style>

                  <div className="flex flex-wrap items-center justify-between gap-3 no-print">
                    <h2 className="text-[20px] font-extrabold flex items-center gap-2 text-[#1A202C]">
                      <span className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center"><Receipt className="w-5 h-5" /></span>
                      طباعة واصل
                    </h2>
                    <div className="flex items-center gap-2">
                      <button onClick={generateNewReceiptNumber} className="h-8 px-3 rounded-full bg-[#1A202C] text-white text-[11px] font-bold flex items-center gap-1"><RefreshCcw className="w-3 h-3" /> رقم جديد</button>
                      <button onClick={saveAndPrintManualReceipt} className="h-8 px-3 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center gap-1"><Printer className="w-3 h-3" /> حفظ وطباعة</button>
                    </div>
                  </div>

                  <div className="bg-white rounded-[22px] border border-[#2563EB]/15 p-5 shadow-sm no-print">
                    <div className="grid md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold mb-1.5 block">اسم المريض</label>
                        <input value={receiptForm.patientName} onChange={e=>setReceiptForm(p=>({...p, patientName:e.target.value}))} placeholder="أحمد محمد" className="w-full h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                      </div>
                      <div className="relative" ref={receiptDoctorAutocompleteRef}>
                        <label className="text-[11px] font-bold mb-1.5 block flex items-center gap-1"><Stethoscope className="w-3 h-3 text-[#2563EB]" /> اسم الدكتور</label>
                        <div className="flex gap-2">
                          <input value={receiptDoctorSearch} onChange={e=>{ setReceiptDoctorSearch(e.target.value); setReceiptForm(p=>({...p, doctorName:e.target.value})); setShowReceiptDoctorSug(true); }} onFocus={()=>setShowReceiptDoctorSug(true)} placeholder="اختر أو اكتب اسم الدكتور..." className="flex-1 h-11 rounded-2xl border-2 border-[#DBEAFE] bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                          <select value="" onChange={e=>{ const s=doctors.find((d:any)=> d.id===e.target.value); if(s){ setReceiptForm(p=>({...p, doctorName:s.value.name})); setReceiptDoctorSearch(s.value.name); } }} className="w-[48px] h-11 rounded-2xl border bg-[#F7FAFF] text-[11px] font-bold"><option value="">▼</option>{doctors.map((d:any)=><option key={d.id} value={d.id}>{d.value.name}</option>)}</select>
                        </div>
                        {showReceiptDoctorSug && (
                          <div className="absolute z-30 top-full mt-2 w-full bg-white border-2 border-[#C3D9FF] rounded-2xl shadow-xl max-h-64 overflow-auto">
                            {receiptDoctorSuggestions.map((d:any)=><button key={d.id} onClick={()=>{ setReceiptForm(p=>({...p, doctorName:d.value.name})); setReceiptDoctorSearch(d.value.name); setShowReceiptDoctorSug(false); }} className="w-full text-right px-4 py-2.5 hover:bg-[#EDF2FF] border-b flex items-center gap-2"><div className="w-7 h-7 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center justify-center">{d.value.name.charAt(0)}</div><span className="font-bold text-[12px]">{d.value.name}</span></button>)}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-4">
                      <label className="text-[11px] font-bold mb-1.5 block flex items-center gap-1.5"><SearchCheck className="w-4 h-4 text-[#2563EB]" /> بحث علاج - {treatmentTypes.length} علاج مع سعر تلقائي</label>
                      <div className="relative" ref={receiptAutocompleteRef}>
                        <div className="flex gap-2">
                          <div className="flex-1 relative">
                            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#2563EB]/40" />
                            <input value={receiptTreatmentSearch} onChange={e=>{ setReceiptTreatmentSearch(e.target.value); setShowReceiptSug(true); }} onFocus={()=>setShowReceiptSug(true)} placeholder="كشف، حشو، زراعة..." className="w-full h-11 rounded-2xl border-2 border-[#DBEAFE] bg-white pr-10 pl-4 text-[13px] font-bold" />
                            {receiptTreatmentSearch && <button onClick={()=>{setReceiptTreatmentSearch(""); setShowReceiptSug(false);}} className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#EDF2FF] flex items-center justify-center"><X className="w-3 h-3" /></button>}
                          </div>
                          <button onClick={()=>{ if(!receiptTreatmentSearch.trim()) return; const exact=receiptTreatSuggestions.find((a:any)=> a.name.toLowerCase()===receiptTreatmentSearch.trim().toLowerCase()); addReceiptTreatment(exact?exact.name:receiptTreatmentSearch.trim(), exact?exact.price:100); }} className="w-12 h-11 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center"><span className="text-[18px] font-bold">+</span></button>
                        </div>
                        {showReceiptSug && (
                          <div className="absolute z-30 top-full mt-2 w-full bg-white border-2 border-[#C3D9FF] rounded-2xl shadow-xl max-h-80 overflow-auto">
                            {receiptTreatSuggestions.map((s:any, idx:number)=><button key={idx} onClick={()=> addReceiptTreatment(s.name, s.price)} className="w-full text-right px-4 py-2.5 hover:bg-[#EDF2FF] border-b flex items-center justify-between gap-2"><span className="font-bold text-[12px]">{s.name}</span><span className="text-[11px] font-bold bg-[#2563EB] text-white px-2.5 py-1 rounded-full">{s.price} د.ل</span></button>)}
                          </div>
                        )}
                      </div>
                      <div className="mt-3 space-y-2">
                        {receiptForm.treatments.map((t:any,i:number)=><div key={t.id||i} className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F7FAFF] border"><div className="w-6 h-6 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center">{i+1}</div><div className="flex-1 font-bold text-[12px]">{t.type}</div><div className="text-[11px] font-extrabold bg-white border px-2.5 py-1 rounded-full text-[#2563EB]">{t.price} د.ل</div><button onClick={()=> removeReceiptTreatment(i)} className="w-6 h-6 rounded-full bg-[#FEF2F2] border flex items-center justify-center text-[#EF4444]"><X className="w-3 h-3" /></button></div>)}
                      </div>
                    </div>
                  </div>

                  <div id="receipt-print-area" className="bg-white rounded-[22px] border-2 border-[#1A202C] p-6 shadow max-w-[700px] mx-auto">
                    <div className="flex flex-col items-center text-center pb-5 border-b-2 border-[#1A202C]">
                      <div className="w-[150px] h-[88px] flex items-center justify-center"><img src="/my-smile-logo.jpg" alt="شعار مركز ابتسامتي" className="w-full h-full object-contain" /></div>
                      <div className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-bold text-[#2563EB] bg-[#EDF2FF] border border-[#C3D9FF] rounded-full px-4 py-1.5"><Building2 className="w-3.5 h-3.5" /> طرابلس السياحية</div>
                      <div className="font-black text-[24px] mt-3 text-[#1A202C]">مركز ابتسامتي <span className="text-[#2563EB] text-[18px]">My Smile</span></div>
                      <div className="mt-3 flex items-center gap-2"><span className="text-[11px] font-bold bg-[#1A202C] text-white px-3 py-1 rounded-full">#{receiptForm.receiptNumber}</span><span className="text-[11px] font-bold bg-[#F7FAFF] border px-3 py-1 rounded-full">{new Date().toLocaleDateString('ar-LY')}</span></div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-5">
                      <div className="bg-[#F7FAFF] border rounded-xl p-3"><div className="text-[10px] text-[#718096] font-bold">اسم المريض</div><div className="font-bold text-[13px] mt-1">{receiptForm.patientName || "................"}</div></div>
                      <div className="bg-[#EFF6FF] border-2 border-[#BFDBFE] rounded-xl p-3"><div className="text-[10px] text-[#2563EB] font-bold flex items-center gap-1"><Stethoscope className="w-3 h-3" /> اسم الدكتور</div><div className="font-bold text-[13px] mt-1">{receiptForm.doctorName || "................"}</div></div>
                    </div>
                    <div className="mt-5">
                      <div className="text-[12px] font-bold mb-2 flex items-center gap-1.5"><Stethoscope className="w-4 h-4 text-[#2563EB]" /> العلاجات</div>
                      <div className="overflow-hidden rounded-xl border-2">
                        <table className="w-full text-[12px]"><thead><tr className="bg-[#1A202C] text-white text-[11px]"><th className="py-2.5 px-3 text-right font-bold">اسم العلاج</th><th className="py-2.5 px-3 w-[100px] text-center font-bold">السعر</th></tr></thead><tbody>{receiptForm.treatments.length>0 ? receiptForm.treatments.map((t:any, idx:number)=><tr key={idx} className={`${idx%2===0?"bg-white":"bg-[#F7FAFF]"} border-t`}><td className="py-2.5 px-3 font-bold">{t.type}</td><td className="py-2.5 px-3 text-center font-extrabold text-[#2563EB]">{t.price} د.ل</td></tr>) : <tr><td colSpan={2} className="py-8 text-center text-gray-400 font-bold">لم تتم إضافة علاجات</td></tr>}</tbody></table>
                      </div>
                    </div>
                    {receiptForm.notes && <div className="mt-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-3"><div className="text-[10px] font-bold text-[#92400E] mb-1">ملاحظات</div><div className="text-[12px] font-bold whitespace-pre-wrap">{receiptForm.notes}</div></div>}
                    <div className="mt-8 pt-6 border-t-2 border-dashed flex justify-center"><div className="text-center"><div className="h-14 border-b-2 border-dotted w-[200px] mx-auto mb-2"></div><div className="text-[11px] font-bold">توقيع ختم</div></div></div>
                    <div className="mt-6 text-center border-t pt-3"><div className="text-[11px] font-bold text-[#4A5568] flex items-center justify-center gap-1.5"><Heart className="w-3 h-3 text-[#EC4899] fill-[#EC4899]" /> شكرا لثقتكم بمركز ابتسامتي My Smile - طرابلس - السياحية</div></div>
                  </div>
                </div>
              )}
            </main>
          </div>


          {/* Patient File Modal - Regular - 5 Tabs */}
          {selectedPatient&&(
            <div className="fixed inset-0 z-50 flex items-start md:items-center justify-center p-0 md:p-6 bg-[#0F172A]/40 backdrop-blur-[6px] overflow-auto">
              <div className="bg-white w-full md:max-w-[860px] min-h-[100vh] md:min-h-0 md:rounded-[24px] shadow-[0_30px_80px_rgba(0,0,0,0.2)] border border-[#E2E8F0] overflow-hidden flex flex-col max-h-[100vh]">
                <div className="shrink-0 p-4 border-b flex items-start justify-between gap-3" style={{borderTop:`3px solid ${getDoctorColor(selectedPatient.value.doctorId)}`}}>
                  <div className="flex gap-3"><div className="w-12 h-12 rounded-[12px] flex items-center justify-center text-white font-bold text-[16px] bg-[#2563EB]" style={{background:getDoctorColor(selectedPatient.value.doctorId)}}>{selectedPatient.value.name.charAt(0)}</div><div><div className="font-bold text-[16px] leading-tight">{selectedPatient.value.name} <span className="text-[11px] font-medium text-[#718096]">({selectedPatient.value.age} سنة)</span></div><div className="text-[11px] text-[#718096] mt-1 flex flex-wrap gap-1.5 font-bold"><span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F7FAFF] border border-[#E2E8F0]">يتبع للدكتور <b>{getDoctorName(selectedPatient.value.doctorId)}</b></span><span className="px-2 py-0.5 rounded-full bg-[#EDF2FF] text-[#2563EB] font-bold border border-[#E2E8F0]">{selectedPatient.value.phone}</span></div></div></div>
                  <div className="flex gap-1.5"><button onClick={()=>openPatientModal(selectedPatient)} className="w-8 h-8 rounded-full bg-[#F7FAFF] border border-[#E2E8F0] flex items-center justify-center"><Edit3 className="w-4 h-4 text-[#2563EB]" /></button><button onClick={()=>setSelectedPatient(null)} className="w-8 h-8 rounded-full bg-[#1A202C] text-white flex items-center justify-center"><X className="w-4 h-4" /></button></div>
                </div>
                <div className="shrink-0 flex gap-1 p-2 bg-[#F7FAFF] border-b overflow-x-auto">
                  {[
                    {id:"info",label:"معلومات",icon:FileText},
                    {id:"treatments",label:`علاجات (${patientTreatments.length})`,icon:Stethoscope},
                    {id:"payments",label:"مدفوعات",icon:CreditCard},
                    {id:"notes",label:"ملاحظات",icon:ScrollText},
                    {id:"timeline",label:"سجل",icon:Clock}
                  ].map(tab=><button key={tab.id} onClick={()=>setPatientTab(tab.id as any)} className={`h-8 px-3.5 rounded-full text-[11px] font-bold whitespace-nowrap flex items-center gap-1 transition border ${patientTab===tab.id?"bg-[#2563EB] text-white shadow border-transparent":"bg-white border-[#E2E8F0] text-[#4A5568] hover:border-[#C3D9FF]"}`}><tab.icon className="w-3 h-3" /> {tab.label}</button>)}
                </div>
                <div className="flex-1 overflow-auto p-4 space-y-4 bg-white">
                  {patientTab==="info"&&<div className="grid md:grid-cols-2 gap-4"><div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm"><div className="text-[11px] text-[#718096] font-bold mb-2">البيانات الأساسية</div><div className="space-y-2 text-[13px] font-medium leading-[1.7]"><div><span className="text-[#718096]">الاسم:</span> <b>{selectedPatient.value.name}</b></div><div><span className="text-[#718096]">الهاتف:</span> <b>{selectedPatient.value.phone}</b></div><div><span className="text-[#718096]">العمر:</span> {selectedPatient.value.age} • {selectedPatient.value.gender}</div><div><span className="text-[#718096]">العنوان:</span> {selectedPatient.value.address||"-"}</div><div><span className="text-[#718096]">تاريخ الإضافة:</span> {formatTripoli(selectedPatient.value.createdAt)}</div><div><span className="text-[#718096]">الدكتور:</span> {getDoctorName(selectedPatient.value.doctorId)}</div></div></div><div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm"><div className="text-[11px] text-[#718096] font-bold mb-2">التاريخ المرضي</div><div className="text-[13px] leading-[1.7] bg-[#F7FAFF] rounded-xl p-3 border border-[#E2E8F0] min-h-[100px]">{selectedPatient.value.medicalHistory||"لا يوجد تاريخ مرضي"}</div></div></div>}
                  {patientTab==="treatments"&&<div className="space-y-4">
                    <div className="bg-[#F7FAFF] border border-[#C3D9FF] rounded-2xl p-4 shadow-sm">
                      <div className="text-[12px] font-bold mb-3 flex items-center gap-2 text-[#1A202C]"><Wand2 className="w-4 h-4 text-[#2563EB]" /> إضافة علاج</div>
                      <div className="flex flex-col md:flex-row gap-2 items-start">
                        <div className="relative flex-1 w-full" ref={autocompleteRefRegular}>
                          <input type="text" placeholder="اكتب بداية العلاج - كشف، حشو، زراعة..." autoComplete="off" value={regularTreatmentSearch} onChange={e=>{ const val = e.target.value; setRegularTreatmentSearch(val); setTreatmentForm(prev=>({...prev, type: val})); const exact = treatmentTypes.find((c:any)=> c.value.name.toLowerCase()===val.toLowerCase()); if(exact){ setTreatmentForm(prev=>({...prev, type: exact.value.name, price: exact.value.defaultPrice})); } setShowRegularSug(true); }} onFocus={()=>setShowRegularSug(true)} className="w-full p-4 border-2 border-blue-100 rounded-2xl text-[13px] font-bold outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-blue-100 bg-white" />
                          {showRegularSug && (
                            <div className="absolute top-full mt-2 bg-white border-2 border-blue-200 rounded-2xl shadow-xl max-h-80 overflow-y-auto z-50 w-full left-0 right-0">
                              {regularTreatmentSuggestions.length>0 ? regularTreatmentSuggestions.map((s:any)=>(<button key={s.id} onClick={()=>{ setRegularTreatmentSearch(s.value.name); setTreatmentForm({type: s.value.name, price: s.value.defaultPrice, notes: treatmentForm.notes}); setShowRegularSug(false); }} className="w-full text-right px-4 py-3 hover:bg-[#EDF2FF] border-b border-[#F1F5F9] last:border-0 flex items-center justify-between gap-2 transition"><span className="font-bold text-[12px] text-[#1A202C] leading-[1.4] flex-1 text-right">{s.value.name}</span><span className="text-[11px] font-bold bg-[#2563EB] text-white px-2.5 py-1 rounded-full shrink-0">{s.value.defaultPrice} د.ل</span></button>)) : (<div className="p-4 text-[12px] text-gray-400 text-center">لا يوجد نتائج - {treatmentTypes.length} علاج متاح</div>)}
                            </div>
                          )}
                        </div>
                        <input type="number" placeholder="السعر" value={treatmentForm.price || ""} onChange={e=>setTreatmentForm(p=>({...p,price:Number(e.target.value)}))} className="w-32 p-4 border-2 border-blue-100 rounded-2xl text-[13px] font-bold outline-none focus:border-[#2563EB] bg-white" />
                        <input value={treatmentForm.notes} onChange={e=>setTreatmentForm(p=>({...p,notes:e.target.value}))} className="flex-1 md:w-40 p-4 border-2 border-blue-100 rounded-2xl text-[12px] font-bold focus:border-[#2563EB] bg-white" placeholder="ملاحظات" />
                        <button onClick={addTreatmentToPatient} className="h-[54px] px-5 rounded-2xl bg-[#2563EB] text-white text-[11px] font-bold flex items-center gap-1 shadow"><Plus className="w-4 h-4" /> إضافة</button>
                      </div>
                      <div className="mt-2 text-[10px] text-[#4A5568] bg-white border border-[#E2E8F0] rounded-xl p-2">💡 اكتب كلمة مثل <b>كشف</b>، تظهر قائمة بجانب الإدخال مع الاسم + السعر، اضغط للاختيار</div>
                    </div>
                    <div className="space-y-2">{patientTreatments.map(t=><div key={t.id} className="flex items-center justify-between p-3 rounded-2xl border border-[#E2E8F0] bg-white shadow-sm"><div className="flex items-center gap-2.5"><div className="w-9 h-9 rounded-full bg-[#F7FAFF] border border-[#E2E8F0] flex items-center justify-center"><Stethoscope className="w-4 h-4 text-[#2563EB]" /></div><div><div className="font-bold text-[13px]">{t.value.type}</div><div className="text-[11px] text-[#718096]">{formatTripoli(t.value.date)} • {t.value.notes||"بدون ملاحظات"}</div></div></div><div className="flex items-center gap-2"><div className="text-[13px] font-bold">{t.value.price} د.ل</div><button onClick={()=>requestDelete(async()=>{ await safeDelete("treatments", t.id, t.value.type); })} className="w-7 h-7 rounded-full bg-[#FEF2F2] border flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button></div></div>)}{patientTreatments.length===0&&<div className="text-center py-6 text-[12px] text-gray-400 font-bold bg-white rounded-2xl border border-dashed border-[#E2E8F0]">لا يوجد علاجات بعد</div>}</div>
                  </div>}
                  {patientTab==="payments"&&<div className="space-y-4"><div className="grid grid-cols-3 gap-2.5"><div className="bg-[#1A202C] text-white rounded-2xl p-3.5"><div className="text-[10px] opacity-70 font-bold">إجمالي العلاجات</div><div className="text-[16px] font-bold mt-1 leading-none">{totalTreatmentsCost} د.ل</div></div><div className="bg-[#F0FFF4] border border-[#BBF7D0] rounded-2xl p-3.5"><div className="text-[10px] text-[#166534] font-bold">المدفوع</div><div className="text-[16px] font-bold mt-1 text-[#166534] leading-none">{totalPaid} د.ل</div></div><div className={`rounded-2xl p-3.5 border ${remaining>0?"bg-[#FEF2F2] border-[#FECACA]":"bg-[#EDF2FF] border-[#C3D9FF]"}`}><div className={`text-[10px] font-bold ${remaining>0?"text-[#DC2626]":"text-[#2563EB]"}`}>المتبقي</div><div className={`text-[16px] font-bold mt-1 leading-none ${remaining>0?"text-[#DC2626]":"text-[#2563EB]"}`}>{remaining} د.ل</div></div></div><div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm"><div className="text-[12px] font-bold mb-3">تسجيل دفعة</div><div className="grid md:grid-cols-6 gap-2"><input type="number" value={paymentForm.amount||""} onChange={e=>setPaymentForm(p=>({...p,amount:Number(e.target.value)}))} placeholder="المبلغ" className="h-10 rounded-full border border-[#E2E8F0] bg-white px-3 text-[12px] font-bold focus:border-[#2563EB]" /><select value={paymentForm.method} onChange={e=>setPaymentForm(p=>({...p,method:e.target.value as any}))} className="h-10 rounded-full border border-[#E2E8F0] bg-white px-2.5 text-[11px] font-bold focus:border-[#2563EB]"><option>كاش</option><option>بطاقة</option><option>تحويل مصرفي</option></select>{paymentForm.method==="بطاقة"&&<input value={paymentForm.last4} onChange={e=>setPaymentForm(p=>({...p,last4:e.target.value}))} placeholder="آخر 4 أرقام" maxLength={4} className="h-10 rounded-full border bg-[#FEF2F2] px-3 text-[12px] font-bold focus:border-[#2563EB]" />}{paymentForm.method==="تحويل مصرفي"&&<><input value={paymentForm.bankName} onChange={e=>setPaymentForm(p=>({...p,bankName:e.target.value}))} placeholder="اسم المصرف" className="h-10 rounded-full border bg-white px-3 text-[11px] font-bold focus:border-[#2563EB]" /><input value={paymentForm.transactionId} onChange={e=>setPaymentForm(p=>({...p,transactionId:e.target.value}))} placeholder="رقم العملية" className="h-10 rounded-full border bg-white px-3 text-[11px] font-bold focus:border-[#2563EB]" /></>}<button onClick={addPaymentToPatient} className="h-10 px-3 rounded-full bg-[#10B981] text-white text-[11px] font-bold flex items-center justify-center gap-1"><Banknote className="w-4 h-4" /> تسجيل دفع</button></div></div><div className="space-y-2">{patientPayments.map(pay=><div key={pay.id} className="flex items-center justify-between p-3 rounded-2xl border bg-white shadow-sm border-[#E2E8F0]"><div className="flex items-center gap-2.5"><div className={`w-8 h-8 rounded-full flex items-center justify-center border ${pay.value.method==="كاش"?"bg-[#EDF2FF] text-[#2563EB]":pay.value.method==="بطاقة"?"bg-[#FDF2F8] text-[#EC4899]":"bg-[#F0FFF4] text-[#166534]"}`}>{pay.value.method==="كاش"?<Banknote className="w-4 h-4" />:pay.value.method==="بطاقة"?<CreditCard className="w-4 h-4" />:<Landmark className="w-4 h-4" />}</div><div><div className="font-bold text-[12px]">{pay.value.amount} د.ل • {pay.value.method} {pay.value.last4?`•••• ${pay.value.last4}`:""} {pay.value.bankName?`• ${pay.value.bankName}`:""}</div><div className="text-[10px] text-[#718096]">{formatTripoli(pay.value.date)} {pay.value.transactionId?`• ${pay.value.transactionId}`:""}</div></div></div><button onClick={()=>requestDelete(async()=>{ await safeDelete("payments", pay.id, `${pay.value.amount} د.ل`); })} className="w-7 h-7 rounded-full bg-[#FEF2F2] border flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button></div>)}</div></div>}
                  {patientTab==="notes"&&<div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm"><div className="text-[13px] font-bold mb-3">ملاحظات المريض</div><div className="text-[13px] leading-[1.7] bg-[#F7FAFF] rounded-xl p-4 border border-[#E2E8F0] min-h-[120px]">{selectedPatient.value.notes||"لا يوجد ملاحظات"}</div></div>}
                  {patientTab==="timeline"&&<div className="space-y-2">{patientActivities.map(a=><div key={a.id} className="flex gap-2.5 p-3 rounded-2xl bg-[#F7FAFF] border border-[#E2E8F0]"><div className="w-7 h-7 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center"><Clock className="w-4 h-4 text-[#2563EB]" /></div><div className="flex-1"><div className="text-[12px] font-bold">{a.value.action} - {a.value.entityName}</div><div className="text-[11px] text-[#718096] mt-1">{a.value.details}</div><div className="text-[10px] text-gray-400 mt-1">{formatTripoli(a.value.timestamp)}</div></div></div>)}{patientActivities.length===0&&<div className="text-center py-6 text-[12px] text-gray-400">لا يوجد سجل</div>}</div>}
                </div>
              </div>
            </div>
          )}

          {selectedCompanyPatient&&(
            <div className="fixed inset-0 z-50 flex items-start md:items-center justify-center p-0 md:p-6 bg-[#0F172A]/40 backdrop-blur-[6px] overflow-auto">
              <div className="bg-white w-full md:max-w-[860px] min-h-[100vh] md:min-h-0 md:rounded-[24px] shadow-[0_30px_80px_rgba(0,0,0,0.2)] border border-[#E2E8F0] overflow-hidden flex flex-col max-h-[100vh]">
                <div className="shrink-0 p-4 border-b flex items-start justify-between gap-3" style={{borderTop:`3px solid #2563EB`}}>
                  <div className="flex gap-3"><div className="w-12 h-12 rounded-[12px] flex items-center justify-center text-white font-bold text-[16px] bg-[#2563EB]">{selectedCompanyPatient.value.name.charAt(0)}</div><div><div className="font-bold text-[16px] leading-tight">{selectedCompanyPatient.value.name} <span className="text-[11px] font-medium text-[#718096]">({selectedCompanyPatient.value.companyName})</span></div><div className="text-[11px] text-[#718096] mt-1 flex flex-wrap gap-1.5 font-bold"><span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F7FAFF] border border-[#E2E8F0]">الدكتور <b>{getDoctorName(selectedCompanyPatient.value.doctorId)}</b></span><span className="px-2 py-0.5 rounded-full bg-[#EDF2FF] text-[#2563EB] font-bold border border-[#E2E8F0]">{selectedCompanyPatient.value.phone}</span></div></div></div>
                  <div className="flex gap-1.5"><button onClick={()=>openCompanyPatientModal(selectedCompanyPatient)} className="w-8 h-8 rounded-full bg-[#F7FAFF] border border-[#E2E8F0] flex items-center justify-center"><Edit3 className="w-4 h-4 text-[#2563EB]" /></button><button onClick={()=>setSelectedCompanyPatient(null)} className="w-8 h-8 rounded-full bg-[#1A202C] text-white flex items-center justify-center"><X className="w-4 h-4" /></button></div>
                </div>
                <div className="shrink-0 flex gap-1 p-2 bg-[#F7FAFF] border-b overflow-x-auto">
                  {[
                    {id:"info",label:"معلومات",icon:FileText},
                    {id:"treatments",label:`علاجات (${companyPatientTreatments.length})`,icon:Stethoscope},
                    {id:"payments",label:"مدفوعات",icon:CreditCard},
                    {id:"timeline",label:"سجل",icon:Clock}
                  ].map(tab=><button key={tab.id} onClick={()=>setCompanyPatientTab(tab.id as any)} className={`h-8 px-3.5 rounded-full text-[11px] font-bold whitespace-nowrap flex items-center gap-1 transition border ${companyPatientTab===tab.id?"bg-[#2563EB] text-white shadow border-transparent":"bg-white border-[#E2E8F0] text-[#4A5568] hover:border-[#C3D9FF]"}`}><tab.icon className="w-3 h-3" /> {tab.label}</button>)}
                </div>
                <div className="flex-1 overflow-auto p-4 space-y-4 bg-white">
                  {companyPatientTab==="info"&&<div className="grid md:grid-cols-2 gap-4"><div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm"><div className="text-[11px] text-[#718096] font-bold mb-2">بيانات شركة</div><div className="space-y-2 text-[13px] font-medium leading-[1.7]"><div><span className="text-[#718096]">الاسم:</span> <b>{selectedCompanyPatient.value.name}</b></div><div><span className="text-[#718096]">الشركة:</span> <b>{selectedCompanyPatient.value.companyName}</b></div><div><span className="text-[#718096]">الهاتف:</span> <b>{selectedCompanyPatient.value.phone}</b></div><div><span className="text-[#718096]">العنوان:</span> {selectedCompanyPatient.value.address||"-"}</div><div><span className="text-[#718096]">الدكتور:</span> {getDoctorName(selectedCompanyPatient.value.doctorId)}</div></div></div><div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm"><div className="text-[11px] text-[#718096] font-bold mb-2">ملاحظات</div><div className="text-[13px] leading-[1.7] bg-[#F7FAFF] rounded-xl p-3 border border-[#E2E8F0] min-h-[100px]">{selectedCompanyPatient.value.notes||"لا يوجد"}</div></div></div>}
                  {companyPatientTab==="treatments"&&<div className="space-y-4">
                    <div className="bg-[#F7FAFF] border border-[#C3D9FF] rounded-2xl p-4 shadow-sm">
                      <div className="text-[12px] font-bold mb-3 flex items-center gap-2 text-[#1A202C]"><Wand2 className="w-4 h-4 text-[#2563EB]" /> إضافة علاج شركة</div>
                      <div className="flex flex-col md:flex-row gap-2 items-start">
                        <div className="relative flex-1 w-full" ref={autocompleteRef}>
                          <input type="text" placeholder="اكتب بداية العلاج - كشف، حشو..." autoComplete="off" value={companyTreatmentSearch} onChange={e=>{ const val = e.target.value; setCompanyTreatmentSearch(val); setCompanyTreatmentForm(prev=>({...prev, type: val})); const exact = companyCatalog.find((c:any)=> c.value.name.toLowerCase()===val.toLowerCase()); if(exact){ setCompanyTreatmentForm(prev=>({...prev, type: exact.value.name, price: exact.value.price})); } setShowCompanySug(true); }} onFocus={()=>setShowCompanySug(true)} className="w-full p-4 border-2 border-blue-100 rounded-2xl text-[13px] font-bold outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-blue-100 bg-white" />
                          {showCompanySug && (
                            <div className="absolute top-full mt-2 bg-white border-2 border-blue-200 rounded-2xl shadow-xl max-h-80 overflow-y-auto z-50 w-full left-0 right-0">
                              {companyTreatmentSuggestions.length>0 ? companyTreatmentSuggestions.map((s:any)=>(<button key={s.id} onClick={()=>{ setCompanyTreatmentSearch(s.value.name); setCompanyTreatmentForm({type: s.value.name, price: s.value.price, notes: companyTreatmentForm.notes}); setShowCompanySug(false); }} className="w-full text-right px-4 py-3 hover:bg-[#EDF2FF] border-b border-[#F1F5F9] last:border-0 flex items-center justify-between gap-2 transition"><span className="font-bold text-[12px] text-[#1A202C] leading-[1.4] flex-1 text-right">{s.value.name}</span><span className="text-[11px] font-bold bg-[#2563EB] text-white px-2.5 py-1 rounded-full shrink-0">{s.value.price} د.ل</span></button>)) : (<div className="p-4 text-[12px] text-gray-400 text-center">لا يوجد نتائج - {companyCatalog.length} علاج شركة</div>)}
                            </div>
                          )}
                        </div>
                        <input type="number" placeholder="السعر" value={companyTreatmentForm.price || ""} onChange={e=>setCompanyTreatmentForm(p=>({...p,price:Number(e.target.value)}))} className="w-32 p-4 border-2 border-blue-100 rounded-2xl text-[13px] font-bold outline-none focus:border-[#2563EB] bg-white" />
                        <input value={companyTreatmentForm.notes} onChange={e=>setCompanyTreatmentForm(p=>({...p,notes:e.target.value}))} className="flex-1 md:w-40 p-4 border-2 border-blue-100 rounded-2xl text-[12px] font-bold focus:border-[#2563EB] bg-white" placeholder="ملاحظات" />
                        <button onClick={addCompanyTreatment} className="h-[54px] px-5 rounded-2xl bg-[#2563EB] text-white text-[11px] font-bold flex items-center gap-1 shadow"><Plus className="w-4 h-4" /> إضافة</button>
                      </div>
                    </div>
                    <div className="space-y-2">{companyPatientTreatments.map(t=><div key={t.id} className="flex items-center justify-between p-3 rounded-2xl border border-[#E2E8F0] bg-white shadow-sm"><div className="flex items-center gap-2.5"><div className="w-9 h-9 rounded-full bg-[#F7FAFF] border border-[#E2E8F0] flex items-center justify-center"><Stethoscope className="w-4 h-4 text-[#2563EB]" /></div><div><div className="font-bold text-[13px]">{t.value.type}</div><div className="text-[11px] text-[#718096]">{formatTripoli(t.value.date)} • {t.value.notes||"بدون ملاحظات"}</div></div></div><div className="flex items-center gap-2"><div className="text-[13px] font-bold">{t.value.price} د.ل</div><button onClick={()=>requestDelete(async()=>{ await safeDelete("companyTreatments", t.id, t.value.type); })} className="w-7 h-7 rounded-full bg-[#FEF2F2] border flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button></div></div>)}{companyPatientTreatments.length===0&&<div className="text-center py-6 text-[12px] text-gray-400 font-bold bg-white rounded-2xl border border-dashed border-[#E2E8F0]">لا يوجد علاجات</div>}</div>
                  </div>}
                  {companyPatientTab==="payments"&&<div className="space-y-4"><div className="grid grid-cols-3 gap-2.5"><div className="bg-[#1A202C] text-white rounded-2xl p-3.5"><div className="text-[10px] opacity-70 font-bold">إجمالي</div><div className="text-[16px] font-bold mt-1 leading-none">{totalCompanyTreatmentsCost} د.ل</div></div><div className="bg-[#F0FFF4] border border-[#BBF7D0] rounded-2xl p-3.5"><div className="text-[10px] text-[#166534] font-bold">المدفوع</div><div className="text-[16px] font-bold mt-1 text-[#166534] leading-none">{totalCompanyPaid} د.ل</div></div><div className={`rounded-2xl p-3.5 border ${remainingCompany>0?"bg-[#FEF2F2] border-[#FECACA]":"bg-[#EDF2FF] border-[#C3D9FF]"}`}><div className={`text-[10px] font-bold ${remainingCompany>0?"text-[#DC2626]":"text-[#2563EB]"}`}>المتبقي</div><div className={`text-[16px] font-bold mt-1 leading-none ${remainingCompany>0?"text-[#DC2626]":"text-[#2563EB]"}`}>{remainingCompany} د.ل</div></div></div><div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm"><div className="text-[12px] font-bold mb-3">تسجيل دفعة شركة</div><div className="grid md:grid-cols-6 gap-2"><input type="number" value={companyPaymentForm.amount||""} onChange={e=>setCompanyPaymentForm(p=>({...p,amount:Number(e.target.value)}))} placeholder="المبلغ" className="h-10 rounded-full border border-[#E2E8F0] bg-white px-3 text-[12px] font-bold focus:border-[#2563EB]" /><select value={companyPaymentForm.method} onChange={e=>setCompanyPaymentForm(p=>({...p,method:e.target.value as any}))} className="h-10 rounded-full border border-[#E2E8F0] bg-white px-2.5 text-[11px] font-bold focus:border-[#2563EB]"><option>كاش</option><option>بطاقة</option><option>تحويل مصرفي</option></select>{companyPaymentForm.method==="بطاقة"&&<input value={companyPaymentForm.last4} onChange={e=>setCompanyPaymentForm(p=>({...p,last4:e.target.value}))} placeholder="آخر 4 أرقام" maxLength={4} className="h-10 rounded-full border bg-[#FEF2F2] px-3 text-[12px] font-bold focus:border-[#2563EB]" />}{companyPaymentForm.method==="تحويل مصرفي"&&<><input value={companyPaymentForm.bankName} onChange={e=>setCompanyPaymentForm(p=>({...p,bankName:e.target.value}))} placeholder="اسم المصرف" className="h-10 rounded-full border bg-white px-3 text-[11px] font-bold focus:border-[#2563EB]" /><input value={companyPaymentForm.transactionId} onChange={e=>setCompanyPaymentForm(p=>({...p,transactionId:e.target.value}))} placeholder="رقم العملية" className="h-10 rounded-full border bg-white px-3 text-[11px] font-bold focus:border-[#2563EB]" /></>}<button onClick={addCompanyPayment} className="h-10 px-3 rounded-full bg-[#10B981] text-white text-[11px] font-bold flex items-center justify-center gap-1"><Banknote className="w-4 h-4" /> تسجيل دفع</button></div></div><div className="space-y-2">{companyPatientPayments.map(pay=><div key={pay.id} className="flex items-center justify-between p-3 rounded-2xl border bg-white shadow-sm border-[#E2E8F0]"><div className="flex items-center gap-2.5"><div className={`w-8 h-8 rounded-full flex items-center justify-center border ${pay.value.method==="كاش"?"bg-[#EDF2FF] text-[#2563EB]":pay.value.method==="بطاقة"?"bg-[#FDF2F8] text-[#EC4899]":"bg-[#F0FFF4] text-[#166534]"}`}>{pay.value.method==="كاش"?<Banknote className="w-4 h-4" />:pay.value.method==="بطاقة"?<CreditCard className="w-4 h-4" />:<Landmark className="w-4 h-4" />}</div><div><div className="font-bold text-[12px]">{pay.value.amount} د.ل • {pay.value.method} {pay.value.last4?`•••• ${pay.value.last4}`:""} {pay.value.bankName?`• ${pay.value.bankName}`:""}</div><div className="text-[10px] text-[#718096]">{formatTripoli(pay.value.date)} {pay.value.transactionId?`• ${pay.value.transactionId}`:""}</div></div></div><button onClick={()=>requestDelete(async()=>{ await safeDelete("companyPayments", pay.id, `${pay.value.amount} د.ل`); })} className="w-7 h-7 rounded-full bg-[#FEF2F2] border flex items-center justify-center"><Trash2 className="w-3 h-3 text-[#EF4444]" /></button></div>)}</div></div>}
                  {companyPatientTab==="timeline"&&<div className="space-y-2">{companyPatientActivities.map(a=><div key={a.id} className="flex gap-2.5 p-3 rounded-2xl bg-[#F7FAFF] border border-[#E2E8F0]"><div className="w-7 h-7 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center"><Clock className="w-4 h-4 text-[#2563EB]" /></div><div className="flex-1"><div className="text-[12px] font-bold">{a.value.action} - {a.value.entityName}</div><div className="text-[11px] text-[#718096] mt-1">{a.value.details}</div><div className="text-[10px] text-gray-400 mt-1">{formatTripoli(a.value.timestamp)}</div></div></div>)}{companyPatientActivities.length===0&&<div className="text-center py-6 text-[12px] text-gray-400">لا يوجد سجل</div>}</div>}
                </div>
              </div>
            </div>
          )}

          {/* Modals */}
          {showDoctorModal&&(
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#0F172A]/40 backdrop-blur-[6px]">
              <div className="bg-white w-full max-w-[440px] rounded-[24px] p-6 border border-[#E2E8F0] shadow-[0_30px_80px_rgba(0,0,0,0.2)]">
                <div className="flex items-center justify-between mb-5"><h3 className="font-extrabold text-[15px] flex items-center gap-2"><Stethoscope className="w-5 h-5 text-[#2563EB]" /> {editingDoctor?"تعديل دكتور":"إضافة دكتور"}</h3><button onClick={()=>setShowDoctorModal(false)} className="w-8 h-8 rounded-full bg-[#F7FAFF] flex items-center justify-center"><X className="w-4 h-4" /></button></div>
                <div className="space-y-3">
                  <input value={doctorForm.name} onChange={e=>setDoctorForm((p:any)=>({...p,name:e.target.value}))} placeholder="اسم الدكتور" className="w-full h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                  <select value={doctorForm.specialty} onChange={e=>setDoctorForm((p:any)=>({...p,specialty:e.target.value}))} className="w-full h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]">{specialties.map(s=><option key={s} value={s}>{s}</option>)}</select>
                  <input value={doctorForm.phone} onChange={e=>setDoctorForm((p:any)=>({...p,phone:e.target.value}))} placeholder="رقم الهاتف" className="w-full h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                  <div className="flex gap-2 items-center"><input type="color" value={doctorForm.color} onChange={e=>setDoctorForm((p:any)=>({...p,color:e.target.value}))} className="w-10 h-10 rounded-full border" /><span className="text-[11px] text-[#718096]">لون الملف</span></div>
                  <button onClick={saveDoctor} className="w-full h-11 rounded-full bg-[#2563EB] text-white text-[13px] font-bold">حفظ</button>
                </div>
              </div>
            </div>
          )}
          {showPatientModal&&(
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#0F172A]/40 backdrop-blur-[6px]">
              <div className="bg-white w-full max-w-[480px] rounded-[24px] p-6 border border-[#E2E8F0] shadow-[0_30px_80px_rgba(0,0,0,0.2)] max-h-[90vh] overflow-auto">
                <div className="flex items-center justify-between mb-5"><h3 className="font-extrabold text-[15px]">{editingPatient?"تعديل مريض عادي":"مريض عادي جديد"}</h3><button onClick={()=>setShowPatientModal(false)} className="w-8 h-8 rounded-full bg-[#F7FAFF] flex items-center justify-center"><X className="w-4 h-4" /></button></div>
                <div className="space-y-3">
                  <input value={patientForm.name} onChange={e=>setPatientForm((p:any)=>({...p,name:e.target.value}))} placeholder="الاسم الكامل" className="w-full h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                  <div className="grid grid-cols-2 gap-2"><input value={patientForm.phone} onChange={e=>setPatientForm((p:any)=>({...p,phone:e.target.value}))} placeholder="الهاتف" className="h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" /><input type="number" value={patientForm.age} onChange={e=>setPatientForm((p:any)=>({...p,age:Number(e.target.value)}))} placeholder="العمر" className="h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" /></div>
                  <div className="grid grid-cols-2 gap-2"><select value={patientForm.gender} onChange={e=>setPatientForm((p:any)=>({...p,gender:e.target.value}))} className="h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]"><option>ذكر</option><option>أنثى</option></select><select value={patientForm.doctorId} onChange={e=>setPatientForm((p:any)=>({...p,doctorId:e.target.value}))} className="h-11 rounded-2xl border bg-white px-4 text-[12px] font-bold outline-none focus:border-[#2563EB]"><option value="">اختر الدكتور</option>{doctors.map(d=><option key={d.id} value={d.id}>{d.value.name}</option>)}</select></div>
                  <input value={patientForm.address} onChange={e=>setPatientForm((p:any)=>({...p,address:e.target.value}))} placeholder="العنوان" className="w-full h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                  <textarea value={patientForm.medicalHistory} onChange={e=>setPatientForm((p:any)=>({...p,medicalHistory:e.target.value}))} placeholder="التاريخ المرضي" className="w-full h-20 rounded-2xl border bg-white p-3 text-[12px] font-bold outline-none focus:border-[#2563EB]" />
                  <textarea value={patientForm.notes} onChange={e=>setPatientForm((p:any)=>({...p,notes:e.target.value}))} placeholder="ملاحظات" className="w-full h-20 rounded-2xl border bg-white p-3 text-[12px] font-bold outline-none focus:border-[#2563EB]" />
                  <button onClick={savePatient} className="w-full h-11 rounded-full bg-[#2563EB] text-white text-[13px] font-bold">حفظ المريض العادي</button>
                </div>
              </div>
            </div>
          )}
          {showCompanyPatientModal&&(
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#0F172A]/40 backdrop-blur-[6px]">
              <div className="bg-white w-full max-w-[480px] rounded-[24px] p-6 border border-[#E2E8F0] shadow-[0_30px_80px_rgba(0,0,0,0.2)] max-h-[90vh] overflow-auto">
                <div className="flex items-center justify-between mb-5"><h3 className="font-extrabold text-[15px]">{editingCompanyPatient?"تعديل مريض شركة":"مريض شركة جديد"}</h3><button onClick={()=>setShowCompanyPatientModal(false)} className="w-8 h-8 rounded-full bg-[#F7FAFF] flex items-center justify-center"><X className="w-4 h-4" /></button></div>
                <div className="space-y-3">
                  <input value={companyPatientForm.name} onChange={e=>setCompanyPatientForm((p:any)=>({...p,name:e.target.value}))} placeholder="اسم المريض" className="w-full h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                  <input value={companyPatientForm.companyName} onChange={e=>setCompanyPatientForm((p:any)=>({...p,companyName:e.target.value}))} placeholder="اسم الشركة" className="w-full h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                  <div className="grid grid-cols-2 gap-2"><input value={companyPatientForm.phone} onChange={e=>setCompanyPatientForm((p:any)=>({...p,phone:e.target.value}))} placeholder="الهاتف" className="h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" /><input type="number" value={companyPatientForm.age} onChange={e=>setCompanyPatientForm((p:any)=>({...p,age:Number(e.target.value)}))} placeholder="العمر" className="h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" /></div>
                  <select value={companyPatientForm.doctorId} onChange={e=>setCompanyPatientForm((p:any)=>({...p,doctorId:e.target.value}))} className="w-full h-11 rounded-2xl border bg-white px-4 text-[12px] font-bold outline-none focus:border-[#2563EB]"><option value="">اختر الدكتور</option>{doctors.map(d=><option key={d.id} value={d.id}>{d.value.name}</option>)}</select>
                  <input value={companyPatientForm.address} onChange={e=>setCompanyPatientForm((p:any)=>({...p,address:e.target.value}))} placeholder="العنوان" className="w-full h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                  <button onClick={saveCompanyPatient} className="w-full h-11 rounded-full bg-[#2563EB] text-white text-[13px] font-bold">حفظ مريض الشركة</button>
                </div>
              </div>
            </div>
          )}
          {showCatalogModal&&(
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#0F172A]/40 backdrop-blur-[6px]">
              <div className="bg-white w-full max-w-[440px] rounded-[24px] p-6 border border-[#E2E8F0] shadow-[0_30px_80px_rgba(0,0,0,0.2)]">
                <div className="flex items-center justify-between mb-5"><h3 className="font-extrabold text-[15px]">{editingCatalog?"تعديل علاج شركة":"إضافة علاج شركة"}</h3><button onClick={()=>setShowCatalogModal(false)} className="w-8 h-8 rounded-full bg-[#F7FAFF] flex items-center justify-center"><X className="w-4 h-4" /></button></div>
                <div className="space-y-3">
                  <input value={catalogForm.name} onChange={e=>setCatalogForm((p:any)=>({...p,name:e.target.value}))} placeholder="اسم العلاج" className="w-full h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                  <input type="number" value={catalogForm.price} onChange={e=>setCatalogForm((p:any)=>({...p,price:Number(e.target.value)}))} placeholder="السعر" className="w-full h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#2563EB]" />
                  <input value={catalogForm.description} onChange={e=>setCatalogForm((p:any)=>({...p,description:e.target.value}))} placeholder="وصف" className="w-full h-11 rounded-2xl border bg-white px-4 text-[12px] font-bold outline-none focus:border-[#2563EB]" />
                  <button onClick={saveCatalog} className="w-full h-11 rounded-full bg-[#2563EB] text-white text-[13px] font-bold">حفظ</button>
                </div>
              </div>
            </div>
          )}
          {showPharmacyProductModal&&(
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#0F172A]/40 backdrop-blur-[6px]">
              <div className="bg-white w-full max-w-[440px] rounded-[24px] p-6 border border-[#E2E8F0] shadow-[0_30px_80px_rgba(0,0,0,0.2)]">
                <div className="flex items-center justify-between mb-5"><h3 className="font-extrabold text-[15px] flex items-center gap-2"><Pill className="w-5 h-5 text-[#EC4899]" /> {editingPharmacyProduct?"تعديل منتج صيدلية":"إضافة منتج صيدلية"}</h3><button onClick={()=>setShowPharmacyProductModal(false)} className="w-8 h-8 rounded-full bg-[#F7FAFF] flex items-center justify-center"><X className="w-4 h-4" /></button></div>
                <div className="space-y-3">
                  <input value={pharmacyProductForm.name} onChange={e=>setPharmacyProductForm((p:any)=>({...p,name:e.target.value}))} placeholder="اسم المنتج - مثل: معجون أسنان حساس" className="w-full h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#EC4899]" />
                  <div className="grid grid-cols-2 gap-2"><input type="number" value={pharmacyProductForm.price} onChange={e=>setPharmacyProductForm((p:any)=>({...p,price:Number(e.target.value)}))} placeholder="السعر د.ل" className="h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#EC4899]" /><input type="number" value={pharmacyProductForm.quantity} onChange={e=>setPharmacyProductForm((p:any)=>({...p,quantity:Number(e.target.value)}))} placeholder="الكمية" className="h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#EC4899]" /></div>
                  <div className="grid grid-cols-2 gap-2"><input value={pharmacyProductForm.category} onChange={e=>setPharmacyProductForm((p:any)=>({...p,category:e.target.value}))} placeholder="التصنيف: عام، مسكنات..." className="h-11 rounded-2xl border bg-white px-4 text-[12px] font-bold outline-none focus:border-[#EC4899]" /><input value={pharmacyProductForm.description} onChange={e=>setPharmacyProductForm((p:any)=>({...p,description:e.target.value}))} placeholder="وصف" className="h-11 rounded-2xl border bg-white px-4 text-[12px] font-bold outline-none focus:border-[#EC4899]" /></div>
                  <button onClick={savePharmacyProduct} className="w-full h-11 rounded-full bg-[#EC4899] text-white text-[13px] font-bold">حفظ منتج الصيدلية - محاسبة مستقلة</button>
                </div>
              </div>
            </div>
          )}
          {showDeleteModal&&(
            <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#0F172A]/40 backdrop-blur-[8px]">
              <div className="bg-white w-full max-w-[400px] rounded-[24px] p-6 border border-[#E2E8F0] shadow-[0_30px_80px_rgba(0,0,0,0.2)]">
                <div className="flex items-center gap-2 mb-4"><div className="w-9 h-9 rounded-full bg-[#FEF2F2] flex items-center justify-center"><ShieldAlert className="w-5 h-5 text-[#EF4444]" /></div><h3 className="font-bold text-[14px]">تأكيد الحذف</h3></div>
                <p className="text-[12px] text-[#4A5568] mb-4 leading-[1.7]">أدخل كود الحذف للتأكيد. هذا الإجراء لا يمكن التراجع عنه.</p>
                <input value={deleteCodeInput} onChange={e=>setDeleteCodeInput(e.target.value)} placeholder="كود الحذف" className="w-full h-11 rounded-2xl border bg-white px-4 text-[13px] font-bold outline-none focus:border-[#EF4444]" />
                <div className="flex gap-2 mt-4"><button onClick={()=>setShowDeleteModal(false)} className="flex-1 h-10 rounded-full bg-[#F7FAFF] border border-[#E2E8F0] text-[12px] font-bold">إلغاء</button><button onClick={confirmDelete} className="flex-1 h-10 rounded-full bg-[#EF4444] text-white text-[12px] font-bold">حذف نهائي</button></div>
              </div>
            </div>
          )}

          {toast&&<div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[80] bg-[#1A202C] text-white text-[12px] font-bold px-5 py-2.5 rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.2)] border border-white/10 max-w-[90vw] text-center">{toast}</div>}
        </>
      )}
    </div>
  );
}
