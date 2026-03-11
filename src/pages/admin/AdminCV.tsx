import { ProfileSectionManager } from '@/components/admin/ProfileSectionManager';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Eye } from 'lucide-react';

export default function AdminCV() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold">CV / Resume Page Management</h2>
          <p className="text-muted-foreground">Manage each CV section separately</p>
        </div>
        <Button variant="outline" asChild>
          <a href="/cv" target="_blank" rel="noopener noreferrer">
            <Eye className="h-4 w-4 mr-2" />
            View Live Page
          </a>
        </Button>
      </div>

      <Tabs defaultValue="education" className="w-full">
        <TabsList className="grid grid-cols-5 w-full">
          <TabsTrigger value="education">Education</TabsTrigger>
          <TabsTrigger value="experience">Experience</TabsTrigger>
          <TabsTrigger value="teaching">Teaching</TabsTrigger>
          <TabsTrigger value="certifications">Certifications</TabsTrigger>
          <TabsTrigger value="skills">Skills</TabsTrigger>
        </TabsList>

        <TabsContent value="education" className="mt-6">
          <ProfileSectionManager
            table="profile_education"
            title="Education"
            queryKey="admin-profile-education"
            fields={[
              { name: 'degree', label: 'Degree / Certificate', type: 'text', placeholder: 'e.g. M.Sc. in EEE' },
              { name: 'institution', label: 'Institution', type: 'text', placeholder: 'e.g. AIUB' },
              { name: 'period', label: 'Period', type: 'text', placeholder: 'e.g. Sep 2023 - Jun 2025' },
              { name: 'cgpa', label: 'CGPA / GPA', type: 'text', placeholder: '3.97/4.00' },
              { name: 'description', label: 'Description', type: 'textarea', placeholder: 'Key achievements and details' },
              { name: 'is_current', label: 'Currently Studying', type: 'switch', defaultValue: false },
              { name: 'order_index', label: 'Order', type: 'number', defaultValue: 0 },
            ]}
          />
        </TabsContent>

        <TabsContent value="experience" className="mt-6">
          <ProfileSectionManager
            table="profile_experiences"
            title="Professional Experience"
            queryKey="admin-profile-experiences"
            fields={[
              { name: 'title', label: 'Job Title', type: 'text', placeholder: 'e.g. Research Assistant' },
              { name: 'organization', label: 'Organization', type: 'text', placeholder: 'e.g. BRAC University' },
              { name: 'period', label: 'Period', type: 'text', placeholder: 'e.g. July 2025 - Present' },
              { name: 'description', label: 'Short Description', type: 'textarea' },
              { name: 'responsibilities', label: 'Responsibilities (one per line)', type: 'array', placeholder: 'One responsibility per line' },
              { name: 'is_current', label: 'Currently Working', type: 'switch', defaultValue: false },
              { name: 'show_on_about', label: 'Show on About Page', type: 'switch', defaultValue: true },
              { name: 'show_on_cv', label: 'Show on CV Page', type: 'switch', defaultValue: true },
              { name: 'order_index', label: 'Order', type: 'number', defaultValue: 0 },
            ]}
          />
        </TabsContent>

        <TabsContent value="teaching" className="mt-6">
          <ProfileSectionManager
            table="profile_teaching"
            title="Teaching Experience"
            queryKey="admin-profile-teaching"
            fields={[
              { name: 'title', label: 'Role', type: 'text', placeholder: 'e.g. Instructor' },
              { name: 'program', label: 'Program Name', type: 'text', placeholder: 'Program or course name' },
              { name: 'tool', label: 'Tool/Software', type: 'text', placeholder: 'e.g. DIgSILENT PowerFactory' },
              { name: 'description', label: 'Description', type: 'textarea' },
              { name: 'is_current', label: 'Currently Teaching', type: 'switch', defaultValue: true },
              { name: 'order_index', label: 'Order', type: 'number', defaultValue: 0 },
            ]}
          />
        </TabsContent>

        <TabsContent value="certifications" className="mt-6">
          <ProfileSectionManager
            table="profile_certifications"
            title="Certifications"
            queryKey="admin-profile-certifications"
            fields={[
              { name: 'title', label: 'Certification Name', type: 'text', placeholder: 'e.g. CCNA: Introduction to Networks' },
              { name: 'organization', label: 'Issuing Organization', type: 'text', placeholder: 'e.g. Cisco' },
              { name: 'year', label: 'Year', type: 'text', placeholder: '2024' },
              { name: 'order_index', label: 'Order', type: 'number', defaultValue: 0 },
            ]}
          />
        </TabsContent>

        <TabsContent value="skills" className="mt-6">
          <ProfileSectionManager
            table="profile_skills"
            title="Skills"
            queryKey="admin-profile-skills"
            fields={[
              { name: 'name', label: 'Skill Name', type: 'text', placeholder: 'e.g. Python' },
              { name: 'category', label: 'Category', type: 'text', placeholder: 'e.g. Programming & AI/ML' },
              { name: 'proficiency_level', label: 'Proficiency (%)', type: 'number', defaultValue: 80 },
              { name: 'show_on_about', label: 'Show on About', type: 'switch', defaultValue: true },
              { name: 'show_on_cv', label: 'Show on CV', type: 'switch', defaultValue: true },
              { name: 'order_index', label: 'Order', type: 'number', defaultValue: 0 },
            ]}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
