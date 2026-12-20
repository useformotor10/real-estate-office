const AUTH_METHODS = ['createOffice','signIn','signOut','getSession','listOffices','selectOffice','getContext','listMembers','listInvitations','inviteMember','acceptInvitation','revokeInvitation'];
const LISTING_REPOSITORY_METHODS = ['list','create','update','remove'];

function assertMethods(provider, methods, label) {
  if (!provider || typeof provider !== 'object') throw new TypeError(label + ' provider must be an object.');
  const missing = methods.filter((method) => typeof provider[method] !== 'function');
  if (missing.length) throw new TypeError(label + ' provider is missing: ' + missing.join(', '));
  return provider;
}

// Keep UI dependent on contracts, not on a vendor SDK or concrete mock implementation.
export const assertAuthProvider = (provider) => assertMethods(provider, AUTH_METHODS, 'Auth');
export const assertListingRepository = (repository) => assertMethods(repository, LISTING_REPOSITORY_METHODS, 'Listing repository');
