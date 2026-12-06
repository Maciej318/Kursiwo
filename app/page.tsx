import CourseSection from "./Components/CourseSection";
import HeroSection from "./Components/HeroSection";
import InformationSection from "./Components/InformationSection";
import PageLayout from "./Components/PageLayout";
import { getPublishedCourses } from "./data/queries";

export default async function Home() {
  const courses = await getPublishedCourses(6);

  return (
    <PageLayout>
      <HeroSection />
      <CourseSection courses={courses} />
      <InformationSection />
    </PageLayout>
  );
}
