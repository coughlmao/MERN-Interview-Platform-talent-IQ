export interface Events {
  "clerk/user.created": {
    data: {
      id: string;
      email_addresses: Array<{ email_address: string }>;
      first_name: string | null;
      last_name: string | null;
      image_url: string | null;
    };
  };

  "clerk/user.deleted": {
    data: {
      id: string;
    };
  };
}

export type ClerkUserCreatedEvent = Events["clerk/user.created"];
export type ClerkUserDeletedEvent = Events["clerk/user.deleted"];
