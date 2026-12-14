import { Navigate, Route, Routes, useParams } from 'react-router';
import { ResourceForm } from './form/ResourceForm';
import { ResourceList } from './form/ResourceList';
import { Layout } from './Layout';
import { profileFields, resources } from './resources';
import { Dashboard } from './screens/Dashboard';
import { MediaLibrary } from './screens/MediaLibrary';

function List() {
	const resource = resources[useParams().resource ?? ''];
	if (!resource) return <Navigate to="/" replace />;
	return <ResourceList key={resource.path} path={resource.path} title={resource.title} columns={resource.columns} orderable={resource.orderable} newLabel={`New ${resource.singular}`} />;
}

function Edit() {
	const { resource: name = '', id } = useParams();
	const resource = resources[name];
	if (!resource) return <Navigate to="/" replace />;
	const editId = id === 'new' ? undefined : id;
	return (
		<ResourceForm
			key={`${name}-${id}`}
			path={resource.path}
			title={editId ? `Edit ${resource.singular}` : `New ${resource.singular}`}
			fields={resource.fields}
			id={editId}
			publicPath={resource.publicPath}
			deleteWarning={resource.deleteWarning}
		/>
	);
}

export function App() {
	return (
		<Routes>
			<Route element={<Layout />}>
				<Route index element={<Dashboard />} />
				<Route path="profile" element={<ResourceForm path="/profile" title="Profile" fields={profileFields} single />} />
				<Route path="media" element={<MediaLibrary />} />
				<Route path=":resource" element={<List />} />
				<Route path=":resource/:id" element={<Edit />} />
				<Route path="*" element={<Navigate to="/" replace />} />
			</Route>
		</Routes>
	);
}
