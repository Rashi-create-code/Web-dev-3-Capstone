import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import ProductCard from '../components/ProductCard';
import { Empty, Loader, Pagination } from '../components/ui';

// All filters live in the URL, so a filtered view can be shared or bookmarked.
export default function Home() {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(params.get('search') || '');

  const get = (k, d = '') => params.get(k) || d;
  const setParam = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: 1, ...changes }).forEach(([k, v]) => (v === '' || v === false ? next.delete(k) : next.set(k, v)));
    setParams(next);
  };

  useEffect(() => { api.categories().then((r) => setCategories(r.data.categories)).catch(() => {}); }, []);

  // debounce the search box
  useEffect(() => {
    const t = setTimeout(() => { if (search !== get('search')) setParam({ search }); }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const query = params.toString();
  useEffect(() => {
    setLoading(true);
    setError('');
    api.products({
      search: get('search'), category: get('category'), minPrice: get('minPrice'), maxPrice: get('maxPrice'),
      inStock: get('inStock'), sort: get('sort', '-createdAt'), page: get('page', 1), limit: 12
    })
      .then((r) => { setProducts(r.data.products); setMeta(r.meta); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const clear = () => { setSearch(''); setParams({}); };

  return (
    <div className="container">
      <section className="hero">
        <h1>Everyday gear, delivered.</h1>
        <p>Browse products from independent sellers, save favourites and track every order.</p>
        <input
          className="search"
          type="search"
          placeholder="Search headphones, jackets, books..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search products"
        />
      </section>

      <div className="shop-layout">
        <aside className="filters card">
          <h3>Filters</h3>
          <div className="field"><span>Category</span>
            <div className="chips">
              <button className={!get('category') ? 'chip on' : 'chip'} onClick={() => setParam({ category: '' })}>All</button>
              {categories.map((c) => (
                <button key={c._id} className={get('category') === c._id ? 'chip on' : 'chip'} onClick={() => setParam({ category: c._id })}>{c.name}</button>
              ))}
            </div>
          </div>
          <div className="field"><span>Price range ($)</span>
            <div className="row">
              <input type="number" min="0" placeholder="Min" value={get('minPrice')} onChange={(e) => setParam({ minPrice: e.target.value })} />
              <input type="number" min="0" placeholder="Max" value={get('maxPrice')} onChange={(e) => setParam({ maxPrice: e.target.value })} />
            </div>
          </div>
          <label className="check">
            <input type="checkbox" checked={get('inStock') === 'true'} onChange={(e) => setParam({ inStock: e.target.checked ? 'true' : '' })} />
            In stock only
          </label>
          <div className="field"><span>Sort by</span>
            <select value={get('sort', '-createdAt')} onChange={(e) => setParam({ sort: e.target.value })}>
              <option value="-createdAt">Newest</option>
              <option value="price">Price: low to high</option>
              <option value="-price">Price: high to low</option>
              <option value="rating">Top rated</option>
              <option value="sold">Best selling</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>
          <button className="btn ghost" onClick={clear}>Clear filters</button>
        </aside>

        <section>
          {meta && !loading && <p className="muted count">{meta.total} product{meta.total === 1 ? '' : 's'}</p>}
          {loading ? <Loader text="Loading products..." /> : error ? (
            <Empty title="Could not load products">{error}</Empty>
          ) : products.length === 0 ? (
            <Empty title="No products match">Try a different search or clear the filters.</Empty>
          ) : (
            <div className="grid">{products.map((p) => <ProductCard key={p._id} product={p} />)}</div>
          )}
          <Pagination meta={meta} onPage={(p) => { setParam({ page: p }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
        </section>
      </div>
    </div>
  );
}
