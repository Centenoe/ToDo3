export default {
  providers: [
    {
      // Clerk issuer domain — extracted from the publishable key
      // The pk_test key encodes "flying-gobbler-98.clerk.accounts.dev"
      domain: "https://flying-gobbler-98.clerk.accounts.dev",
      applicationID: "convex",
    },
  ],
};
