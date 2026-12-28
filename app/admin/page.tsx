// src/app/admin/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MessageCircle, CheckCircle2, Trash2, LogOut, Pencil, X } from 'lucide-react';
import { Order, Product } from '../data';
import { useI18n } from '../lib/i18n';
import { useProductCache } from '../components/ProductCacheProvider';

export default function AdminDashboard() {
  const router = useRouter();
  const { locale, dir } = useI18n();
  const { rememberProducts, removeProduct } = useProductCache();
  const tr = (ar: string, fr: string) => locale === 'ar' ? ar : fr;
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmittingLogin, setIsSubmittingLogin] = useState(false);
  const [activeTab, setActiveTab] = useState<'products' | 'manage'>('products');
  const [ordersList, setOrdersList] = useState<Order[]>([]);
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [price, setPrice] = useState('');
  const [image, setImage] = useState('');
  const [description, setDescription] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [category, setCategory] = useState('casual');
  const [sizes, setSizes] = useState('S, M, L, XL, XXL');
  const [available, setAvailable] = useState(true);

  const loadData = () => {
    fetch('/api/orders?limit=100').then(res => {
      if (res.status === 401) setIsLoggedIn(false);
      return res.ok ? res.json() : null;
    }).then(data => { if (data) setOrdersList(data.orders || []); });
    fetch(`/api/products?limit=48&t=${Date.now()}`).then(res => res.ok ? res.json() : { products: [] }).then(data => { setProductsList(data.products || []); rememberProducts(data.products || [], true); });
  };

  // التحقق من وجود جلسة سارية بالفعل (مثلاً بعد تحديث الصفحة)
  useEffect(() => {
    fetch('/api/admin/login')
      .then(res => res.json())
      .then(data => setIsLoggedIn(!!data.loggedIn))
      .catch(() => {})
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    loadData();
    const timer = setInterval(loadData, 30000); // picks up new orders
    return () => clearInterval(timer);
  }, [isLoggedIn]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return setError(tr('الصورة يجب ألا تتجاوز 4 ميغابايت.', 'L’image ne doit pas dépasser 4 Mo.'));
    const preview = URL.createObjectURL(file);
    setImagePreview(preview);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      const response = await fetch('/api/upload', { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || tr('تعذر رفع الصورة.', 'Échec du téléversement de l’image.'));
      setImage(data.url);
    } catch (err) {
      setImagePreview(null);
      setError(err instanceof Error ? err.message : tr('تعذر رفع الصورة.', 'Impossible de téléverser l’image.'));
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingLogin(true);
    setError('');

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setIsLoggedIn(true);
        setPassword('');
      } else {
        setError(data.error || tr('حدث خطأ أثناء تسجيل الدخول.', 'Une erreur est survenue pendant la connexion.'));
      }
    } catch {
      setError(tr('تعذر الاتصال بالخادم، حاول مرة أخرى.', 'Impossible de contacter le serveur. Réessayez.'));
    } finally {
      setIsSubmittingLogin(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/login', { method: 'DELETE' });
    setIsLoggedIn(false);
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setTitle(''); setTitleAr(''); setPrice(''); setImage('');
    setDescription(''); setDescriptionAr(''); setImagePreview(null);
    setCategory('casual'); setSizes('S, M, L, XL, XXL'); setAvailable(true);
    setError('');
  };

  const handleEditProduct = (product: Product) => {
    setEditingProductId(product.id);
    setTitle(product.titleFr || product.title || '');
    setTitleAr(product.titleAr || '');
    setPrice(String(product.price ?? ''));
    setImage(product.image || '');
    setDescription(product.descriptionFr || product.description || '');
    setDescriptionAr(product.descriptionAr || '');
    setImagePreview(product.image || null);
    setCategory(product.category || 'casual');
    setSizes((product.sizes || []).join(', '));
    setAvailable(product.available !== false);
    setError('');
    setActiveTab('products');
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !titleAr.trim() || !price || !image) {
      setError(tr('أدخل اسم المنتج باللغتين والسعر وارفع صورة المنتج.', 'Veuillez saisir le nom du produit dans les deux langues, le prix et une image.'));
      return;
    }
    setIsSavingProduct(true);
    setError('');
    try {
      const response = await fetch(editingProductId ? '/api/products/' + editingProductId : '/api/products', {
        method: editingProductId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(), titleFr: title.trim(), titleAr: titleAr.trim(),
          price: Number(price), image, available, category,
          sizes: sizes.split(',').map(s => s.trim()).filter(Boolean),
          description: description.trim(), descriptionFr: description.trim(),
          descriptionAr: descriptionAr.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || tr('تعذر حفظ المنتج.', 'Impossible d’enregistrer le produit.'));
      alert(editingProductId ? tr('تم تحديث المنتج بنجاح!', 'Le produit a été mis à jour.') : tr('تم نشر المنتج بنجاح!', 'Le produit a été publié.'));
      resetProductForm();
      setActiveTab('manage');
      loadData();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : tr('تعذر حفظ المنتج.', 'Impossible d’enregistrer le produit.'));
    } finally {
      setIsSavingProduct(false);
    }
  };

  const runAction = async (url: string, method: 'PATCH' | 'DELETE', body?: Record<string, string>) => {
    const res = await fetch(url, { method, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }).catch(() => null);
    if (res?.status === 401) return setIsLoggedIn(false);
    if (!res?.ok) return alert(tr('تعذر تنفيذ العملية. حاول مرة أخرى.', 'Impossible d’effectuer cette opération. Réessayez.'));
    if (method === 'DELETE' && url.startsWith('/api/products/')) {
      const deletedProductId = url.split('/').pop();
      if (deletedProductId) removeProduct(deletedProductId);
    }
    loadData();
    router.refresh();
  };

  const handleDeleteProduct = async (id: string, title: string) => {
    if (confirm(tr(`هل تريد حذف "${title}" نهائياً؟`, `Voulez-vous supprimer définitivement « ${title} » ?`))) await runAction(`/api/products/${id}`, 'DELETE');
  };

  const handleConfirmOrder = (id: string) => runAction(`/api/orders/${id}`, 'PATCH', { action: 'confirm' });

  const openProductOrders = async (productId: string) => {
    const nextId = expandedProductId === productId ? null : productId;
    setExpandedProductId(nextId);
    if (!nextId) return;
    const unread = ordersList.filter(order => order.productId === productId && order.isRead !== true);
    if (!unread.length) return;
    await Promise.all(unread.map(order => fetch(`/api/orders/${order.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'read' }) })));
    setOrdersList(current => current.map(order => order.productId === productId ? { ...order, isRead: true } : order));
  };

  const handleDeleteOrder = async (id: string) => {
    if (confirm(tr('هل تريد حذف هذه الطلبية نهائياً؟', 'Voulez-vous supprimer définitivement cette commande ?'))) await runAction(`/api/orders/${id}`, 'DELETE');
  };

  const getWhatsappLink = (phone: string) => `https://wa.me/216${phone.replace(/\D/g, '').slice(-8)}`;

  if (checkingSession) {
    return <div className="text-center py-32 text-stone-400 text-sm font-light">{tr('جاري التحقق من الجلسة...', 'Vérification de la session...')}</div>;
  }

  if (!isLoggedIn) {
    return (
      <div className="max-w-md mx-auto mt-28 p-8 bg-white border border-stone-200 rounded-lg shadow-sm">
        <h2 className="text-xl font-light tracking-widest text-center mb-8 text-stone-950">NORTHFORM — {tr('إدارة المتجر', 'Administration du magasin')}</h2>
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-[11px] font-bold text-stone-400 uppercase mb-2">{tr('كلمة المرور الإدارية', 'Mot de passe administrateur')}</label>
            <input
              type="password"
              className="w-full p-3 border border-stone-200 rounded-md focus:border-stone-900 outline-none text-center text-sm tracking-widest"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmittingLogin}
            />
          </div>
          {error && <p className="text-xs text-stone-500 text-center font-light">{error}</p>}
          <button type="submit" disabled={isSubmittingLogin} className="w-full bg-stone-900 text-white py-3.5 rounded-md text-xs font-bold tracking-widest uppercase hover:bg-stone-800 transition disabled:opacity-50">
            {isSubmittingLogin ? tr('جاري التحقق...', 'Vérification...') : tr('تسجيل الدخول', 'Connexion')}
          </button>
        </form>
      </div>
    );
  }


  return (
    <div dir={dir} className="max-w-4xl mx-auto mt-12 p-6">
      <div className="flex items-center justify-between border-b border-stone-200/60 mb-10 gap-6 text-sm">
        <div className="flex gap-6">
          <button onClick={() => setActiveTab('products')} className={`pb-3 font-medium tracking-wide border-b transition-all ${activeTab === 'products' ? 'border-stone-900 text-stone-900 font-semibold' : 'border-transparent text-stone-400'}`}>
            {tr('إضافة منتج', 'Ajouter un produit')}
          </button>
          <button onClick={() => setActiveTab('manage')} className={`pb-3 font-medium tracking-wide border-b transition-all ${activeTab === 'manage' ? 'border-stone-900 text-stone-900 font-semibold' : 'border-transparent text-stone-400'}`}>
            {tr('إدارة المنتجات', 'Gérer les produits')} ({productsList.length})
          </button>
        </div>
        <button onClick={handleLogout} className="flex items-center gap-1.5 text-xs font-bold text-stone-400 hover:text-stone-900 transition pb-3">
          <LogOut size={14} /> {tr('خروج', 'Déconnexion')}
        </button>
      </div>

      {activeTab === 'products' && (
        <div className="bg-white border border-stone-200/60 p-8 rounded-lg shadow-sm">
          <h2 className="text-lg font-medium mb-6">{editingProductId ? tr('تعديل المنتج وتغيير صورته', 'Modifier le produit et son image') : tr('إضافة منتج جديد', 'Ajouter un nouveau produit')}</h2>
          <form onSubmit={handleSaveProduct} className="space-y-6">
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div>
              <label className="block text-xs font-bold text-stone-400 uppercase mb-1">Nom du produit (français) *</label>
              <input type="text" required className="w-full p-3 border border-stone-200 rounded-md outline-none focus:border-stone-900 text-sm" placeholder="Ex. : Chemise Oxford classique" dir="ltr" lang="fr" value={title} onChange={e => setTitle(e.target.value)} />
              <input type="text" required className="w-full mt-3 p-3 border border-stone-200 rounded-md outline-none focus:border-stone-900 text-sm" placeholder="اسم المنتج بالعربية" dir="rtl" lang="ar" value={titleAr} onChange={e => setTitleAr(e.target.value)} />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-400 uppercase mb-1">{tr('السعر (د.ت) *', 'Prix (TND) *')}</label>
              <input type="number" dir="ltr" lang={locale} required className="w-full p-3 border border-stone-200 rounded-md outline-none focus:border-stone-900 text-sm" placeholder="220" value={price} onChange={e => setPrice(e.target.value)} />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-400 uppercase mb-2">{tr('صورة المنتج (Cloudinary) *', 'Image du produit (Cloudinary) *')}</label>
              <div className="flex items-center gap-4 border border-dashed border-stone-300 p-4 rounded-md bg-stone-50">
                <input type="file" accept="image/*" required={!image} onChange={handleImageUpload} className="text-xs text-stone-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-stone-900 file:text-white hover:file:bg-stone-800 cursor-pointer" />
                {imagePreview && <img src={imagePreview} alt="Preview" className="h-16 w-12 object-cover rounded border bg-white shadow-sm" />}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-400 uppercase mb-1">{tr('وصف المنتج (اختياري)', 'Description du produit (facultatif)')}</label>
              <textarea rows={3} className="w-full p-3 border border-stone-200 rounded-md outline-none focus:border-stone-900 text-sm" placeholder="Décrivez le tissu, la taille et la coupe..." dir="ltr" lang="fr" value={description} onChange={e => setDescription(e.target.value)} />
              <textarea rows={3} className="w-full mt-3 p-3 border border-stone-200 rounded-md outline-none focus:border-stone-900 text-sm" placeholder="وصف المنتج بالعربية..." dir="rtl" lang="ar" value={descriptionAr} onChange={e => setDescriptionAr(e.target.value)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <select aria-label="Catégorie" value={category} onChange={e => setCategory(e.target.value)} className="p-3 border border-stone-200 rounded-md">
                <option value="shirts">Chemises</option><option value="casual">Casual</option><option value="streetwear">Streetwear</option><option value="formal">Élégance</option>
              </select>
              <input aria-label="Tailles" placeholder="S, M, L" value={sizes} onChange={e => setSizes(e.target.value)} className="p-3 border border-stone-200 rounded-md" />
              <label className="flex items-center gap-2"><input type="checkbox" checked={available} onChange={e => setAvailable(e.target.checked)} /> {tr('متوفر', 'Disponible')}</label>
            </div>

            <div className="flex gap-3">
              <button type="submit" disabled={isSavingProduct} className="flex-1 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold tracking-widest uppercase py-4 rounded-md transition shadow-sm disabled:opacity-50">
                {isSavingProduct ? tr('جارٍ الحفظ...', 'Enregistrement...') : editingProductId ? tr('حفظ التعديلات', 'Enregistrer les modifications') : tr('حفظ ونشر المنتج', 'Enregistrer et publier')}
              </button>
              {editingProductId && <button type="button" onClick={resetProductForm} className="px-5 border border-stone-300 rounded-md text-sm flex items-center gap-2"><X size={15} /> {tr('إلغاء', 'Annuler')}</button>}
            </div>
          </form>
        </div>
      )}

      {activeTab === 'manage' && (
        <div className="space-y-3">
          {productsList.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-lg border border-stone-200/60 text-stone-400 text-sm font-light">{tr('لا توجد أي منتجات حالياً بالمتجر.', 'Aucun produit pour le moment.')}</div>
          ) : productsList.map((product) => {
            const productOrders = ordersList.filter(order => order.productId === product.id);
            const unreadCount = productOrders.filter(order => order.isRead !== true).length;
            const isExpanded = expandedProductId === product.id;
            return (
              <section key={product.id} className="bg-white rounded-lg border border-stone-200/60 shadow-sm overflow-hidden">
                <div className="p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <img src={product.image} alt={product.title} className="w-14 h-14 object-cover rounded-md border border-stone-200" />
                    <div><h3 className="font-medium text-stone-900 text-sm">{product.title}</h3><p className="text-xs text-stone-500">{product.price} د.ت</p></div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button onClick={() => handleEditProduct(product)} className="text-xs font-bold text-stone-700 border border-stone-300 px-3 py-1.5 rounded-full hover:bg-stone-50 transition flex items-center gap-1"><Pencil size={12} /> {tr('تعديل', 'Modifier')}</button>
                    <button onClick={() => handleDeleteProduct(product.id, product.title)} className="text-xs font-bold text-red-500 border border-red-200 px-3 py-1.5 rounded-full hover:bg-red-50 transition">{tr('حذف', 'Supprimer')}</button>
                    <button onClick={() => openProductOrders(product.id)} className="text-xs font-bold text-stone-800 border border-stone-300 px-3 py-1.5 rounded-full hover:bg-stone-50 transition">
                      {tr('الطلبات', 'Commandes')} ({productOrders.length}) {unreadCount > 0 && <span className="ms-1 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-red-600 px-1 text-white">{unreadCount}</span>}
                    </button>
                  </div>
                </div>
                {isExpanded && <div className="border-t border-stone-200 bg-stone-50 p-4 space-y-3">
                  {productOrders.length === 0 ? <p className="text-sm text-stone-500 text-center py-5">{tr('لا توجد طلبات لهذا المنتج بعد.', 'Aucune commande pour ce produit.')}</p> : productOrders.map(order => (
                    <article key={order.id} className="bg-white border border-stone-200 rounded-md p-4 flex flex-wrap justify-between gap-4">
                      <div className="space-y-1 text-sm">
                        <div className="font-semibold">{order.customerName} <span className="text-xs font-normal text-stone-400">#{order.id.slice(-6)}</span></div>
                        <p className="text-stone-600">{tr('الكمية', 'Quantité')}: {order.quantity} · {tr('المقاس المطلوب', 'Taille demandée')}: {order.size || tr('غير محدد', 'Non précisée')} · {tr('السعر', 'Prix')}: {order.productPrice ?? product.price} {locale === 'ar' ? 'د.ت' : 'TND'}</p>
                        <p className="text-xs text-stone-500">{order.customerCity}، {order.customerCountry} · {order.createdAt}</p>
                        <a href={getWhatsappLink(order.customerPhone)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-green-700 font-semibold"><MessageCircle size={14}/>{order.customerPhone}</a>
                        <p className="text-xs text-stone-500">{tr('الحالة', 'Statut')}: {order.status === 'confirmed' ? tr('مؤكد', 'Confirmée') : tr('في انتظار التأكيد', 'En attente de confirmation')}</p>
                      </div>
                      <div className="flex items-start gap-2">
                        {order.status !== 'confirmed' && <button onClick={() => handleConfirmOrder(order.id)} className="text-xs font-bold text-green-700 border border-green-200 px-3 py-1.5 rounded-full hover:bg-green-50"><CheckCircle2 size={14} className="inline me-1"/>{tr('تأكيد', 'Confirmer')}</button>}
                        <button onClick={() => handleDeleteOrder(order.id)} className="text-xs font-bold text-red-500 border border-red-200 px-3 py-1.5 rounded-full hover:bg-red-50"><Trash2 size={14} className="inline me-1"/>{tr('حذف', 'Supprimer')}</button>
                      </div>
                    </article>
                  ))}
                </div>}
              </section>
            );
          })}
        </div>
      )}


    </div>
  );
  
}
