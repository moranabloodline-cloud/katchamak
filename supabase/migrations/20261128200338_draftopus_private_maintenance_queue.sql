-- pg_net's transient queue contains HTTP headers. Only trusted database operators need queue visibility.
revoke all on table net.http_request_queue,net._http_response from public,anon,authenticated;
