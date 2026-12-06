import { isAdmin, isStudent, isTeacher, isParent } from "../auth/roles";
import {
  PERMISSION_COURSE_CREATE,
  PERMISSION_COURSE_DELETE,
  PERMISSION_COURSE_READ,
  PERMISSION_COURSE_UPDATE,
  PERMISSION_LIVE_CLASS_CREATE,
  PERMISSION_LIVE_CLASS_READ,
} from "../auth/permissions";

/**
 * The navigation of the signed-in account.
 *
 * Every entry is derived from the identity that the Identity Service reported
 * (`GET /api/auth/me` for the roles, `GET /api/auth/permissions` for the
 * authorities). The browser never sends a role or a permission, so a link can
 * only appear when the backend itself reports it for this account.
 *
 * A hidden link is a usability feature only. Every protected page and every
 * protected action is checked again by the backend.
 */

export interface NavigationItem {
  label: string;
  /** Optional route target. Parent items omit `to` and expose `children` instead. */
  to?: string;
  /** Matches the active route exactly or as a prefix. */
  end?: boolean;
  /** Child items rendered when the parent is expanded. */
  children?: NavigationItem[];
  /** Optional Lucide icon name rendered beside the label. */
  icon?: string;
  /** When true, this item is a dropdown group header (no direct route). */
  isGroup?: boolean;
}

export interface NavigationOptions {
  roles: readonly string[];
  hasPermission: (permission: string) => boolean;
}

/**
 * Builds the primary navigation of the signed-in account.
 */
export function buildNavigation({
  roles,
  hasPermission,
}: NavigationOptions): NavigationItem[] {
  const items: NavigationItem[] = [
    { label: "Dashboard", to: "/dashboard", end: true, icon: "Layout" },
  ];

  const canManageCourses =
    hasPermission(PERMISSION_COURSE_CREATE) ||
    hasPermission(PERMISSION_COURSE_UPDATE) ||
    hasPermission(PERMISSION_COURSE_DELETE) ||
    hasPermission(PERMISSION_COURSE_READ);

  const canManageLiveClasses =
    hasPermission(PERMISSION_LIVE_CLASS_CREATE) ||
    hasPermission(PERMISSION_LIVE_CLASS_READ);

  // Student-specific direct items (not grouped).
  if (isStudent(roles)) {
    items.push(
      { label: "My Profile", to: "/student/profile", icon: "User" },
      { label: "My Courses", to: "/student/courses", icon: "Book" },
    );
  }

  // ---- Foundation Setup section (Admin only) --------------------------------
  const foundationChildren: NavigationItem[] = [];
  if (isAdmin(roles)) {
    foundationChildren.push(
      { label: "Programs", to: "/admin/academic-catalog/foundation-setup?tab=programs", icon: "Layout" },
      { label: "Grades", to: "/admin/academic-catalog/foundation-setup?tab=grades", icon: "Layout" },
      { label: "Subjects", to: "/admin/academic-catalog/foundation-setup?tab=subjects", icon: "Layout" },
    );
  }
  if (foundationChildren.length > 0) {
    items.push({
      label: "Foundation Setup",
      isGroup: true,
      icon: "Layout",
      children: foundationChildren,
    });
  }

  // ---- Content Library section (Admin only) ---------------------------------
  const contentLibraryChildren: NavigationItem[] = [];
  if (isAdmin(roles)) {
    contentLibraryChildren.push(
      { label: "Topics", to: "/admin/academic-catalog/content-library?tab=topics", icon: "Layout" },
      { label: "Subtopics", to: "/admin/academic-catalog/content-library?tab=subtopics", icon: "Layout" },
    );
  }
  if (contentLibraryChildren.length > 0) {
    items.push({
      label: "Content Library",
      isGroup: true,
      icon: "Book",
      children: contentLibraryChildren,
    });
  }

  // ---- Curriculum Studio section (Admin only) -------------------------------
  const curriculumChildren: NavigationItem[] = [];
  if (isAdmin(roles)) {
    curriculumChildren.push(
      { label: "Syllabus Directory", to: "/admin/academic-catalog/curriculum-studio?view=directory", icon: "Book" },
      { label: "Syllabus Builder", to: "/admin/academic-catalog/curriculum-studio?view=builder", icon: "Layout" },
    );
  }
  if (curriculumChildren.length > 0) {
    items.push({
      label: "Curriculum Studio",
      isGroup: true,
      icon: "GraduationCap",
      children: curriculumChildren,
    });
  }

  // ---- Teaching group ------------------------------------------------------
  const teachingChildren: NavigationItem[] = [];
  if (canManageCourses) {
    teachingChildren.push({ label: "Course Management", to: "/admin/courses", icon: "Presentation" });
  }
  if (isAdmin(roles)) {
    teachingChildren.push({ label: "Content Management", to: "/admin/content", icon: "Layout" });
  }
  if (canManageLiveClasses) {
    teachingChildren.push({ label: "Live Classes", to: "/live-classes", icon: "Monitor" });
    if (hasPermission(PERMISSION_LIVE_CLASS_CREATE)) {
      teachingChildren.push({
        label: "Create Live Class",
        to: "/live-classes/create",
        icon: "Plus",
      });
    }
  }
  if (teachingChildren.length > 0) {
    items.push({
      label: "Teaching",
      isGroup: true,
      icon: "Presentation",
      children: teachingChildren,
    });
  }

  // ---- Administration group ------------------------------------------------
  const adminChildren: NavigationItem[] = [];
  if (isAdmin(roles)) {
    adminChildren.push(
      { label: "Users", to: "/admin/users", icon: "User" },
      { label: "Roles", to: "/admin/roles", icon: "Shield" },
      { label: "Permissions", to: "/admin/permissions", icon: "Key" },
      { label: "Reports", to: "/admin/academic-catalog/reports", icon: "BarChart" },
    );
  }
  if (adminChildren.length > 0) {
    items.push({
      label: "Administration",
      isGroup: true,
      icon: "Shield",
      children: adminChildren,
    });
  }

  return items;
}

/**
 * The route of the dashboard that matches the roles of the account.
 * `null` means that the account holds no role the backend knows about.
 */
export function dashboardRouteForRoles(
  roles: readonly string[] | undefined | null,
): string | null {
  if (isAdmin(roles)) {
    return "/admin/dashboard";
  }

  if (isTeacher(roles)) {
    return "/faculty/dashboard";
  }

  if (isStudent(roles)) {
    return "/student/dashboard";
  }

  if (isParent(roles)) {
    return "/parent/dashboard";
  }

  return null;
}
