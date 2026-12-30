import { FormModal } from './FormModal.jsx';
import { Field } from './ui.jsx';

/** Used to create a project and, when `project` is given, to edit it. */
export function ProjectForm({ project, onSubmit, onClose }) {
  return (
    <FormModal title={project ? 'Edit project' : 'New project'} submitLabel={project ? 'Save changes' : 'Create project'} onSubmit={onSubmit} onClose={onClose}>
      {(errors) => (
        <>
          <Field label="Name" name="name" maxLength={100} defaultValue={project?.name} error={errors.name} />
          <Field label="Description" name="description" as="textarea" rows={3} maxLength={500} defaultValue={project?.description} error={errors.description} />
        </>
      )}
    </FormModal>
  );
}
