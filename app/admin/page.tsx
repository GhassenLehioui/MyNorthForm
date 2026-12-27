// src/app/admin/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MessageCircle, CheckCircle2, Trash2, LogOut, Pencil, X } from 'lucide-react';
import { Order, Product } from '../data';

export default function AdminDashboard() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmittingLogin, setIsSubmittingLogin] = useState(false);
  const [activeTab, setActiveTab] = useState<'products' | 'manage' | 'orders'>('products');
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
    fetch(`/api/products?limit=48&t=${Date.now()}`).then(res => res.ok ? res.json() : { products: [] }).then(data => setProductsList(data.products || []));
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
    if (file.size > 4 * 1024 * 1024) return setError('الصورة يجب ألا تتجاوز 4 ميغابايت.');
    const preview = URL.createObjectURL(file);
    setImagePreview(preview);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      const response = await fetch('/api/upload', { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Image upload failed');
      setImage(data.url);
    } catch (err) {
      setImagePreview(null);
      setError(err instanceof Error ? err.message : 'تعذر رفع الصورة.');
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
        setError(data.error || 'حدث خطأ أثناء تسجيل الدخول.');
      }
    } catch {
      setError('تعذر الاتصال بالسيرفر، حاولي مرة أخرى.');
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
      setError('أدخل اسم المنتج باللغتين والسعر وارفع صورة المنتج.');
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
      if (!response.ok) throw new Error(data.error || 'تعذر حفظ المنتج.');
      alert(editingProductId ? 'تم تحديث المنتج بنجاح!' : 'تم نشر المنتج بنجاح!');
      resetProductForm();
      setActiveTab('manage');
      loadData();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ المنتج.');
    } finally {
      setIsSavingProduct(false);
    }
  };

  const runAction = async (url: string, method: 'PATCH' | 'DELETE', body?: Record<string, string>) => {
    const res = await fetch(url, { method, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }).catch(() => null);
    if (res?.status === 401) return setIsLoggedIn(false);
    if (!res?.ok) return alert('تعذر تنفيذ العملية. حاول مرة أخرى.');
    loadData();
    router.refresh();
  };

  const handleDeleteProduct = async (id: string, title: string) => {
    if (confirm(`هل تريد حذف "${title}" نهائياً؟`)) await runAction(`/api/products/${id}`, 'DELETE');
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
    if (confirm('هل تريد حذف هذه الطلبية نهائياً؟')) await runAction(`/api/orders/${id}`, 'DELETE');
  };

  const getWhatsappLink = (phone: string) => `https://wa.me/216${phone.replace(/\D/g, '').slice(-8)}`;

  if (checkingSession) {
    return <div className="text-center py-32 text-stone-400 text-sm font-light">جاري التحقق من الجلسة...</div>;
  }

  if (!isLoggedIn) {
    return (
      <div className="max-w-md mx-auto mt-28 p-8 bg-white border border-stone-200 rounded-lg shadow-sm">
        <h2 className="text-xl font-light tracking-widest text-center mb-8 text-stone-950">NORTHFORM — إدارة المتجر</h2>
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-[11px] font-bold text-stone-400 uppercase mb-2">كلمة المرور الإدارية</label>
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
            {isSubmittingLogin ? 'جاري التحقق...' : 'تسجيل الدخول'}
          </button>
        </form>
      </div>
    );
  }

  const pendingOrders = ordersList.filter(o => o.status !== 'confirmed');
  const confirmedOrders = ordersList.filter(o => o.status === 'confirmed');

  return (
    <div className="max-w-4xl mx-auto mt-12 p-6">
      <div className="flex items-center justify-between border-b border-stone-200/60 mb-10 gap-6 text-sm">
        <div className="flex gap-6">
          <button onClick={() => setActiveTab('products')} className={`pb-3 font-medium tracking-wide border-b transition-all ${activeTab === 'products' ? 'border-stone-900 text-stone-900 font-semibold' : 'border-transparent text-stone-400'}`}>
            إضافة منتج
          </button>
          <button onClick={() => setActiveTab('manage')} className={`pb-3 font-medium tracking-wide border-b transition-all ${activeTab === 'manage' ? 'border-stone-900 text-stone-900 font-semibold' : 'border-transparent text-stone-400'}`}>
            إدارة المنتجات ({productsList.length})
          </button>
          <button onClick={() => setActiveTab('orders')} className={`pb-3 font-medium tracking-wide border-b transition-all ${activeTab === 'orders' ? 'border-stone-900 text-stone-900 font-semibold' : 'border-transparent text-stone-400'}`}>
            الطلبيات ({pendingOrders.length} قيد الانتظار)
          </button>
        </div>
        <button onClick={handleLogout} className="flex items-center gap-1.5 text-xs font-bold text-stone-400 hover:text-stone-900 transition pb-3">
          <LogOut size={14} /> خروج
        </button>
      </div>

      {activeTab === 'products' && (
        <div className="bg-white border border-stone-200/60 p-8 rounded-lg shadow-sm">
          <h2 className="text-lg font-medium mb-6">{editingProductId ? "تعديل المنتج وتغيير صورته" : "إضافة منتج جديد"}</h2>
          <form onSubmit={handleSaveProduct} className="space-y-6">
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div>
              <label className="block text-xs font-bold text-stone-400 uppercase mb-1">Nom du produit (français) *</label>
              <input type="text" required className="w-full p-3 border border-stone-200 rounded-md outline-none focus:border-stone-900 text-sm" placeholder="مثال: قميص أكسفورد كلاسيكي" value={title} onChange={e => setTitle(e.target.value)} />
              <input type="text" required className="w-full mt-3 p-3 border border-stone-200 rounded-md outline-none focus:border-stone-900 text-sm" placeholder="اسم المنتج بالعربية" value={titleAr} onChange={e => setTitleAr(e.target.value)} />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-400 uppercase mb-1">السعر (د.ت) *</label>
              <input type="number" required className="w-full p-3 border border-stone-200 rounded-md outline-none focus:border-stone-900 text-sm" placeholder="220" value={price} onChange={e => setPrice(e.target.value)} />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-400 uppercase mb-2">صورة المنتج (Cloudinary) *</label>
              <div className="flex items-center gap-4 border border-dashed border-stone-300 p-4 rounded-md bg-stone-50">
                <input type="file" accept="image/*" required={!image} onChange={handleImageUpload} className="text-xs text-stone-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-stone-900 file:text-white hover:file:bg-stone-800 cursor-pointer" />
                {imagePreview && <img src={imagePreview} alt="Preview" className="h-16 w-12 object-cover rounded border bg-white shadow-sm" />}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-400 uppercase mb-1">وصف المنتج (اختياري)</label>
              <textarea rows={3} className="w-full p-3 border border-stone-200 rounded-md outline-none focus:border-stone-900 text-sm" placeholder="أضف تفاصيل القماش والمقاس والقصّة..." value={description} onChange={e => setDescription(e.target.value)} />
              <textarea rows={3} className="w-full mt-3 p-3 border border-stone-200 rounded-md outline-none focus:border-stone-900 text-sm" placeholder="وصف المنتج بالعربية..." value={descriptionAr} onChange={e => setDescriptionAr(e.target.value)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <select aria-label="Catégorie" value={category} onChange={e => setCategory(e.target.value)} className="p-3 border border-stone-200 rounded-md">
                <option value="shirts">Chemises</option><option value="casual">Casual</option><option value="streetwear">Streetwear</option><option value="formal">Élégance</option>
              </select>
              <input aria-label="Tailles" placeholder="S, M, L" value={sizes} onChange={e => setSizes(e.target.value)} className="p-3 border border-stone-200 rounded-md" />
              <label className="flex items-center gap-2"><input type="checkbox" checked={available} onChange={e => setAvailable(e.target.checked)} /> متوفر</label>
            </div>

            <div className="flex gap-3">
              <button type="submit" disabled={isSavingProduct} className="flex-1 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold tracking-widest uppercase py-4 rounded-md transition shadow-sm disabled:opacity-50">
                {isSavingProduct ? 'جارٍ الحفظ...' : editingProductId ? 'حفظ التعديلات' : 'حفظ ونشر المنتج'}
              </button>
              {editingProductId && <button type="button" onClick={resetProductForm} className="px-5 border border-stone-300 rounded-md text-sm flex items-center gap-2"><X size={15} /> إلغاء</button>}
            </div>
          </form>
        </div>
      )}

      {activeTab === 'manage' && (
        <div className="space-y-3">
          {productsList.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-lg border border-stone-200/60 text-stone-400 text-sm font-light">لا توجد أي منتجات حالياً بالمتجر.</div>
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
                    <button onClick={() => handleEditProduct(product)} className="text-xs font-bold text-stone-700 border border-stone-300 px-3 py-1.5 rounded-full hover:bg-stone-50 transition flex items-center gap-1"><Pencil size={12} /> تعديل</button>
                    <button onClick={() => handleDeleteProduct(product.id, product.title)} className="text-xs font-bold text-red-500 border border-red-200 px-3 py-1.5 rounded-full hover:bg-red-50 transition">حذف</button>
                    <button onClick={() => openProductOrders(product.id)} className="text-xs font-bold text-stone-800 border border-stone-300 px-3 py-1.5 rounded-full hover:bg-stone-50 transition">
                      الطلبات ({productOrders.length}) {unreadCount > 0 && <span className="ms-1 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-red-600 px-1 text-white">{unreadCount}</span>}
                    </button>
                  </div>
                </div>
                {isExpanded && <div className="border-t border-stone-200 bg-stone-50 p-4 space-y-3">
                  {productOrders.length === 0 ? <p className="text-sm text-stone-500 text-center py-5">لا توجد طلبات لهذا المنتج بعد.</p> : productOrders.map(order => (
                    <article key={order.id} className="bg-white border border-stone-200 rounded-md p-4 flex flex-wrap justify-between gap-4">
                      <div className="space-y-1 text-sm">
                        <div className="font-semibold">{order.customerName} <span className="text-xs font-normal text-stone-400">#{order.id.slice(-6)}</span></div>
                        <p className="text-stone-600">الكمية: {order.quantity} · المقاس المطلوب: {order.size || 'غير محدد'} · السعر: {order.productPrice ?? product.price} د.ت</p>
                        <p className="text-xs text-stone-500">{order.customerCity}، {order.customerCountry} · {order.createdAt}</p>
                        <a href={getWhatsappLink(order.customerPhone)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-green-700 font-semibold"><MessageCircle size={14}/>{order.customerPhone}</a>
                        <p className="text-xs text-stone-500">الحالة: {order.status === 'confirmed' ? 'مؤكد' : 'في انتظار التأكيد'}</p>
                      </div>
                      <div className="flex items-start gap-2">
                        {order.status !== 'confirmed' && <button onClick={() => handleConfirmOrder(order.id)} className="text-xs font-bold text-green-700 border border-green-200 px-3 py-1.5 rounded-full hover:bg-green-50"><CheckCircle2 size={14} className="inline me-1"/>تأكيد</button>}
                        <button onClick={() => handleDeleteOrder(order.id)} className="text-xs font-bold text-red-500 border border-red-200 px-3 py-1.5 rounded-full hover:bg-red-50"><Trash2 size={14} className="inline me-1"/>حذف</button>
                      </div>
                    </article>
                  ))}
                </div>}
              </section>
            );
          })}
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-10">
          <div>
            <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              قيد الانتظار ({pendingOrders.length})
            </h3>
            <div className="space-y-3">
              {pendingOrders.length === 0 ? (
                <div className="text-center py-10 bg-white rounded-lg border border-stone-200/60 text-stone-400 text-sm font-light">لا توجد طلبيات قيد الانتظار حالياً.</div>
              ) : (
                pendingOrders.map((order) => (
                  <div key={order.id} className="bg-white p-6 rounded-lg border border-amber-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <span className="bg-stone-100 text-stone-800 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-stone-200">{order.id}</span>
                        <h3 className="font-medium text-stone-900 text-base">{order.customerName}</h3>
                      </div>
                      <p className="text-sm text-stone-500 font-light">
                        المنتج المحجوز: <span className="font-normal text-stone-800">{order.productTitle}</span>
                        {' '}× <span className="font-semibold text-stone-900">{order.quantity}</span>
                        {order.size && <> · المقاس: <b>{order.size}</b></>}
                        {order.productPrice != null && <> · المجموع: <b>{order.productPrice * order.quantity} د.ت</b></>}
                      </p>
                      <p className="text-[11px] text-stone-400 font-light">تاريخ تلقي الطلب المباشر: {order.createdAt}</p>
                    </div>

                    <div className="flex flex-col md:items-end gap-3">
                      <div className="bg-stone-50 p-4 rounded-md border border-stone-100 text-xs text-stone-600 min-w-[220px] space-y-1.5">
                        <a href={getWhatsappLink(order.customerPhone)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-green-700 font-bold hover:underline">
                          <MessageCircle size={14} /> {order.customerPhone}
                        </a>
                        <div>📍 العنوان المسجل: <span className="text-stone-900 font-normal">{order.customerCity}، {order.customerCountry}</span></div>
                      </div>

                      <div className="flex gap-2">
                        <button onClick={() => handleConfirmOrder(order.id)} className="flex items-center gap-1.5 text-xs font-bold text-green-700 border border-green-200 px-3 py-1.5 rounded-full hover:bg-green-50 transition">
                          <CheckCircle2 size={14} /> تأكيد
                        </button>
                        <button onClick={() => handleDeleteOrder(order.id)} className="flex items-center gap-1.5 text-xs font-bold text-red-500 border border-red-200 px-3 py-1.5 rounded-full hover:bg-red-50 transition">
                          <Trash2 size={14} /> حذف
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-600"></span>
              مؤكدة ({confirmedOrders.length})
            </h3>
            <div className="space-y-3">
              {confirmedOrders.length === 0 ? (
                <div className="text-center py-10 bg-white rounded-lg border border-stone-200/60 text-stone-400 text-sm font-light">لا توجد طلبيات مؤكدة بعد.</div>
              ) : (
                confirmedOrders.map((order) => (
                  <div key={order.id} className="bg-white p-6 rounded-lg border border-green-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6 opacity-90">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <span className="bg-green-50 text-green-700 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-green-200">{order.id}</span>
                        <h3 className="font-medium text-stone-900 text-base">{order.customerName}</h3>
                      </div>
                      <p className="text-sm text-stone-500 font-light">
                        المنتج المحجوز: <span className="font-normal text-stone-800">{order.productTitle}</span>
                        {' '}× <span className="font-semibold text-stone-900">{order.quantity}</span>
                        {order.size && <> · المقاس: <b>{order.size}</b></>}
                        {order.productPrice != null && <> · المجموع: <b>{order.productPrice * order.quantity} د.ت</b></>}
                      </p>
                      <p className="text-[11px] text-stone-400 font-light">تاريخ تلقي الطلب المباشر: {order.createdAt}</p>
                    </div>

                    <div className="flex flex-col md:items-end gap-3">
                      <a href={getWhatsappLink(order.customerPhone)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-green-700 font-bold text-xs hover:underline">
                        <MessageCircle size={14} /> {order.customerPhone}
                      </a>
                      <button onClick={() => handleDeleteOrder(order.id)} className="flex items-center gap-1.5 text-xs font-bold text-red-500 border border-red-200 px-3 py-1.5 rounded-full hover:bg-red-50 transition">
                        <Trash2 size={14} /> حذف
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
  
}
