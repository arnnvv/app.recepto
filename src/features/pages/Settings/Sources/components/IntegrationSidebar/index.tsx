import Styles from "./index.module.scss";

type Category = "All" | "Communication" | "Social Media" | "Email" | "CRM" | "Other";

interface IntegrationSidebarProps {
  selectedCategory: Category;
  onCategoryChange: (category: Category) => void;
}

const IntegrationSidebar = ({ selectedCategory, onCategoryChange }: IntegrationSidebarProps) => {
  const categories: Category[] = ["All", "Communication", "Social Media", "Email", "CRM", "Other"];

  return (
    <div className={Styles.integrationSidebar}>
      <div className={Styles.sidebarSection}>
        <h3 className={Styles.sidebarSectionTitle}>CATEGORIES</h3>
        <ul className={Styles.sidebarList}>
          {categories.map((category) => (
            <li key={category}>
              <button
                className={`${Styles.sidebarItem} ${selectedCategory === category ? Styles.sidebarItemActive : ""}`}
                onClick={() => onCategoryChange(category)}
              >
                {category}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default IntegrationSidebar;
