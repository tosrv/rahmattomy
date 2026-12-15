import { useCallback, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router';
import { ResourceForm } from './form/ResourceForm';
import { ResourceList } from './form/ResourceList';
import { Layout } from './Layout';
import { profileFields, resources, type Resource } from './resources';
import { Dashboard } from './screens/Dashboard';
import { MediaLibrary } from './screens/MediaLibrary';

function List({ resource, version }: { resource: Resource; version?: number }) {
	return <ResourceList path={resource.path} title={resource.title} columns={resource.columns} orderable={resource.orderable} newLabel={`New ${resource.singular}`} version={version} />;
}

const formProps = (resource: Resource, id: string) => {
	const editId = id === 'new' ? undefined : id;
	return {
		path: resource.path,
		title: editId ? `Edit ${resource.singular}` : `New ${resource.singular}`,
		fields: resource.fields,
		id: editId,
		publicPath: resource.publicPath,
		deleteWarning: resource.deleteWarning,
	};
};

/** The list, with the form in a drawer on top while the address names an item. */
function ListWithDrawer({ resource, id }: { resource: Resource; id?: string }) {
	const navigate = useNavigate();
	const { key } = useLocation();
	const [version, setVersion] = useState(0);
	// Remembered after the address changes back, so the drawer can slide out. A new visit gets a fresh form.
	const [shown, setShown] = useState(id ? { id, key } : null);
	if (id && shown?.key !== key) setShown({ id, key });
	const close = useCallback(() => navigate(resource.path, { replace: true }), [navigate, resource.path]);
	return (
		<>
			<List resource={resource} version={version} />
			{shown && (
				<ResourceForm key={`${shown.id}-${shown.key}`} {...formProps(resource, shown.id)} drawer={{ open: Boolean(id), onClose: close, onChanged: () => setVersion((v) => v + 1) }} />
			)}
		</>
	);
}

function ResourcePage() {
	const { resource: name = '', id } = useParams();
	const resource = resources[name];
	if (!resource) return <Navigate to="/" replace />;
	if (resource.drawer) return <ListWithDrawer key={name} resource={resource} id={id} />;
	return id ? <ResourceForm key={`${name}-${id}`} {...formProps(resource, id)} /> : <List key={name} resource={resource} />;
}

export function App() {
	return (
		<Routes>
			<Route element={<Layout />}>
				<Route index element={<Dashboard />} />
				<Route path="profile" element={<ResourceForm path="/profile" title="Profile" fields={profileFields} single />} />
				<Route path="media" element={<MediaLibrary />} />
				<Route path=":resource/:id?" element={<ResourcePage />} />
				<Route path="*" element={<Navigate to="/" replace />} />
			</Route>
		</Routes>
	);
}
