export default function ItemFilters({ filters, categories, onChange }) {
  function handleChange(event) {
    const { name, value } = event.target;

    onChange({
      ...filters,
      [name]: value,
      page: 1,
    });
  }

  return (
    <div className="filters">
      <input
        type="search"
        name="search"
        placeholder="Search items..."
        value={filters.search}
        onChange={handleChange}
      />

      <select name="category" value={filters.category} onChange={handleChange}>
        <option value="">All categories</option>

        {categories.map((category) => (
          <option key={category.id} value={category.slug}>
            {category.name}
          </option>
        ))}
      </select>

      <input
        name="city"
        placeholder="City"
        value={filters.city}
        onChange={handleChange}
      />

      <select
        name="condition"
        value={filters.condition}
        onChange={handleChange}
      >
        <option value="">All conditions</option>
        <option value="new">New</option>
        <option value="like_new">Like new</option>
        <option value="good">Good</option>
        <option value="fair">Fair</option>
      </select>

      <select name="ordering" value={filters.ordering} onChange={handleChange}>
        <option value="-created_at">Newest first</option>
        <option value="created_at">Oldest first</option>
        <option value="title">Name A-Z</option>
        <option value="-title">Name Z-A</option>
        <option value="-average_rating">Highest rated</option>
        <option value="-review_count">Most reviewed</option>
      </select>
    </div>
  );
}
