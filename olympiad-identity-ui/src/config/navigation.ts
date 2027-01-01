import { isAdmin, isStudent, isTeacher, isParent } from "../auth/roles";
import {
  PERMISSION_COURSE_CREATE,
  PERMISSION_COURSE_DELETE,
  PERMISSION_COURSE_READ,
  PERMISSION_COURSE_UPDATE,
  PERMISSION_LIVE_CLASS_CREATE,
  PERMISSION_LIVE_CLASS_READ,
  PERMISSION_USER_READ,
  PERMISSION_MANAGE,
  PERMISSION_QUESTION_READ,
  PERMISSION_QUESTION_CREATE,
  PERMISSION_QUESTION_REVIEW,
  PERMISSION_QUESTION_PUBLISH,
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
  /** Unique menu ID. */
  id?: string;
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
  /** Permission required to see this item. */
  permission?: string;
  /** Role required to see this item (legacy, prefer permission). */
  role?: string;
}

export interface NavigationOptions {
  roles: readonly string[];
  hasPermission: (permission: string) => boolean;
}

/**
 * Builds the primary navigation of the signed-in account.
 *
 * Restructured into 7 top-level groups:
 *   1. Dashboard
 *   2. Notifications
 *   3. Access Control
 *   4. Catalog
 *   5. Content
 *   6. Course
 *   7. Onboarding
 */
export function buildNavigation({
  roles,
  hasPermission,
}: NavigationOptions): NavigationItem[] {
  const items: NavigationItem[] = [];

  const canManageCourses =
    hasPermission(PERMISSION_COURSE_CREATE) ||
    hasPermission(PERMISSION_COURSE_UPDATE) ||
    hasPermission(PERMISSION_COURSE_DELETE) ||
    hasPermission(PERMISSION_COURSE_READ);

  const canManageLiveClasses =
    hasPermission(PERMISSION_LIVE_CLASS_CREATE) ||
    hasPermission(PERMISSION_LIVE_CLASS_READ);

  // 1. Dashboard
  items.push({
    id: "dashboard",
    label: "Dashboard",
    to: "/dashboard",
    end: true,
    icon: "LayoutDashboard",
  });

  // 2. Notifications
  items.push({
    id: "notifications",
    label: "Notifications",
    to: "/notifications",
    icon: "Bell",
  });

  // 3. Access Control
  const accessControlChildren: NavigationItem[] = [];
  if (isAdmin(roles) || hasPermission(PERMISSION_USER_READ)) {
    accessControlChildren.push({
      id: "users",
      label: "Users",
      to: "/admin/users",
      icon: "Users",
    });
  }
  if (isAdmin(roles) || hasPermission(PERMISSION_MANAGE)) {
    accessControlChildren.push({
      id: "roles-permissions",
      label: "Roles & Permissions",
      to: "/admin/roles",
      icon: "Shield",
    });
  }
  if (accessControlChildren.length > 0) {
    items.push({
      id: "access-control",
      label: "Access Control",
      isGroup: true,
      icon: "ShieldCheck",
      children: accessControlChildren,
    });
  }

  // 4. Catalog
  const catalogChildren: NavigationItem[] = [];

  // Foundation Setup
  const foundationChildren: NavigationItem[] = [];
  if (isAdmin(roles)) {
    foundationChildren.push(
      {
        id: "programs",
        label: "Programs",
        to: "/catalog/programs",
        icon: "BookOpen",
      },
      { id: "grades", label: "Grades", to: "/catalog/grades", icon: "Layers" },
      {
        id: "subjects",
        label: "Subjects",
        to: "/catalog/subjects",
        icon: "BookMarked",
      },
    );
  }
  if (foundationChildren.length > 0) {
    catalogChildren.push({
      id: "foundation-setup",
      label: "Foundation Setup",
      to: "/admin/academic-catalog/foundation-setup",
      isGroup: true,
      icon: "GraduationCap",
      children: foundationChildren,
    });
  }

  // Content Library
  const contentLibraryChildren: NavigationItem[] = [];
  if (isAdmin(roles)) {
    contentLibraryChildren.push(
      {
        id: "topics",
        label: "Topics",
        to: "/catalog/topics",
        icon: "ListTree",
      },
      {
        id: "subtopics",
        label: "Subtopics",
        to: "/catalog/topics?tab=subtopics",
        icon: "GitBranch",
      },
    );
  }
  if (contentLibraryChildren.length > 0) {
    catalogChildren.push({
      id: "content-library",
      label: "Content Library",
      to: "/catalog/topics",
      isGroup: true,
      icon: "FolderTree",
      children: contentLibraryChildren,
    });
  }

  // Curriculum Studio
  const curriculumChildren: NavigationItem[] = [];
  if (isAdmin(roles)) {
    curriculumChildren.push({
      id: "syllabus-directory",
      label: "Syllabus Directory",
      to: "/catalog/curriculum-studio",
      icon: "ClipboardList",
    });
    // Syllabus Builder with nested Topics/Subtopics
    curriculumChildren.push({
      id: "syllabus-builder",
      label: "Syllabus Builder",
      to: "/catalog/curriculums?tab=syllabus-builder",
      isGroup: true,
      icon: "FilePenLine",
      children: [
        {
          id: "curriculum-topics",
          label: "Curriculum Topics",
          to: "/catalog/curriculum-topics",
          icon: "ListTree",
        },
        {
          id: "curriculum-subtopics",
          label: "Curriculum Subtopics",
          to: "/catalog/curriculum-subtopics",
          icon: "GitBranch",
        },
      ],
    });
  }
  if (curriculumChildren.length > 0) {
    catalogChildren.push({
      id: "curriculum-studio",
      label: "Curriculum Studio",
      to: "/catalog/curriculums",
      isGroup: true,
      icon: "School",
      children: curriculumChildren,
    });
  }

  if (catalogChildren.length > 0) {
    items.push({
      id: "catalog",
      label: "Catalog",
      isGroup: true,
      icon: "Library",
      children: catalogChildren,
    });
  }

  // 5. Content
  const contentChildren: NavigationItem[] = [];
  if (isAdmin(roles)) {
    contentChildren.push({
      id: "course-content",
      label: "Course Content",
      to: "/admin/content",
      icon: "FileText",
    });
  }
  // Versions - no existing route, propose /admin/content/versions
  /*if (isAdmin(roles)) {
    contentChildren.push(
      { id: "content-versions", label: "Versions", to: "/admin/content/versions", icon: "History" },
    );
  }*/
  // Question Bank
  const questionBankChildren: NavigationItem[] = [];
  if (hasPermission(PERMISSION_QUESTION_READ)) {
    questionBankChildren.push(
      {
        id: "question-bank-all",
        label: "All Questions",
        to: "/admin/question-bank",
        icon: "Library",
      },
      {
        id: "question-bank-my-questions",
        label: "My Questions",
        to: "/admin/question-bank/drafts",
        icon: "FilePenLine",
      },
      {
        id: "question-bank-tags",
        label: "Question Tags",
        to: "/admin/question-bank/tags",
        icon: "Tag",
      },
    );
  }
  if (hasPermission(PERMISSION_QUESTION_CREATE)) {
    questionBankChildren.push(
      {
        id: "question-bank-create",
        label: "Create Question",
        to: "/admin/question-bank/new",
        icon: "Plus",
        permission: PERMISSION_QUESTION_CREATE,
      },
      {
        id: "question-bank-bulk-import",
        label: "Bulk Question Import",
        to: "/admin/question-bank/bulk-import",
        icon: "Upload",
        permission: PERMISSION_QUESTION_CREATE,
      },
    );
  }
  if (questionBankChildren.length > 0) {
    contentChildren.push({
      id: "question-bank",
      label: "Question Bank",
      to: "/admin/question-bank",
      icon: "LayoutDashboard",
      children: questionBankChildren,
    });
  }
  if (hasPermission(PERMISSION_QUESTION_REVIEW)) {
    contentChildren.push({
      id: "review-queue",
      label: "Review Queue",
      to: "/admin/question-bank/review-queue",
      icon: "Inbox",
      permission: PERMISSION_QUESTION_REVIEW,
    });
    contentChildren.push({
      id: "my-reviews",
      label: "My Reviews",
      to: "/admin/question-bank/my-reviews",
      icon: "UserCheck",
      permission: PERMISSION_QUESTION_REVIEW,
    });
  }
  if (hasPermission(PERMISSION_QUESTION_PUBLISH)) {
    contentChildren.push({
      id: "publishing-queue",
      label: "Publish Queue",
      to: "/admin/question-bank/publishing-queue",
      icon: "Send",
      permission: PERMISSION_QUESTION_PUBLISH,
    });
    contentChildren.push({
      id: "ready-to-publish",
      label: "Ready to Publish",
      to: "/admin/question-bank/ready-to-publish",
      icon: "CalendarCheck",
      permission: PERMISSION_QUESTION_PUBLISH,
    });
  }
  if (hasPermission(PERMISSION_QUESTION_READ)) {
    contentChildren.push({
      id: "approved-questions",
      label: "Approved Questions",
      to: "/admin/question-bank/approved",
      icon: "BadgeCheck",
      permission: PERMISSION_QUESTION_READ,
    });
    contentChildren.push({
      id: "published-questions",
      label: "Published Questions",
      to: "/admin/question-bank/published",
      icon: "Globe",
      permission: PERMISSION_QUESTION_READ,
    });
  }
  if (contentChildren.length > 0) {
    items.push({
      id: "content",
      label: "Content",
      isGroup: true,
      icon: "Files",
      children: contentChildren,
    });
  }

  // 6. Course
  const courseChildren: NavigationItem[] = [];
  if (canManageCourses) {
    courseChildren.push({
      id: "course-management",
      label: "Course Management",
      to: "/admin/courses",
      icon: "Presentation",
    });
  }
  // Modules - no existing route, propose /admin/courses/modules
  if (canManageCourses) {
    courseChildren.push({
      id: "modules",
      label: "Modules",
      to: "/admin/courses/modules",
      icon: "Blocks",
    });
  }
  // Lessons - no existing route, propose /admin/courses/lessons
  if (canManageCourses) {
    courseChildren.push({
      id: "lessons",
      label: "Lessons",
      to: "/admin/courses/lessons",
      icon: "BookOpen",
    });
  }
  // Course Scheduling - no existing route, propose /admin/course-scheduling
  if (canManageCourses || canManageLiveClasses) {
    courseChildren.push({
      id: "course-scheduling",
      label: "Course Scheduling",
      to: "/admin/course-scheduling",
      icon: "CalendarClock",
    });
  }
  // Calendar - no existing route, propose /admin/calendar
  if (canManageCourses || canManageLiveClasses) {
    courseChildren.push({
      id: "calendar",
      label: "Calendar",
      to: "/admin/calendar",
      icon: "CalendarDays",
    });
  }
  // Live Classes (existing, keep under Course)
  if (canManageLiveClasses) {
    courseChildren.push({
      id: "live-classes",
      label: "Live Classes",
      to: "/live-classes",
      icon: "Monitor",
    });
    if (hasPermission(PERMISSION_LIVE_CLASS_CREATE)) {
      courseChildren.push({
        id: "create-live-class",
        label: "Create Live Class",
        to: "/live-classes/create",
        icon: "Plus",
      });
    }
  }
  if (courseChildren.length > 0) {
    items.push({
      id: "course",
      label: "Course",
      isGroup: true,
      icon: "BookOpenCheck",
      children: courseChildren,
    });
  }

  // 7. Onboarding
  const onboardingChildren: NavigationItem[] = [];
  if (isAdmin(roles)) {
    onboardingChildren.push(
      {
        id: "onboard-student",
        label: "Student",
        to: "/admin/onboarding/student",
        icon: "GraduationCap",
      },
      {
        id: "onboard-teacher",
        label: "Teacher",
        to: "/admin/onboarding/teacher",
        icon: "Presentation",
      },
      {
        id: "onboard-coordinator",
        label: "Coordinator",
        to: "/admin/onboarding/coordinator",
        icon: "UsersRound",
      },
    );
  }
  if (onboardingChildren.length > 0) {
    items.push({
      id: "onboarding",
      label: "Onboarding",
      isGroup: true,
      icon: "UserPlus",
      children: onboardingChildren,
    });
  }

  // 8. Reports
  const reportsChildren: NavigationItem[] = [];
  if (isAdmin(roles)) {
    reportsChildren.push(
      {
        id: "reports-overview",
        label: "Overview",
        to: "/admin/reports/overview",
        icon: "Layout",
      },
      {
        id: "reports-students",
        label: "Students",
        to: "/admin/reports/students",
        icon: "User",
      },
      {
        id: "reports-courses",
        label: "Courses",
        to: "/admin/reports/courses",
        icon: "BookOpen",
      },
      {
        id: "reports-content",
        label: "Content",
        to: "/admin/reports/content",
        icon: "Library",
      },
    );
  }
  if (reportsChildren.length > 0) {
    items.push({
      id: "reports",
      label: "Reports",
      isGroup: true,
      icon: "BarChart",
      children: reportsChildren,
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
