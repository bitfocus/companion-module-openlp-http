# OpenLP

Controls [OpenLP](https://openlp.org/), an open source worship presentation program. It works with OpenLP 2.4 and 3.x.

![Example buttons](images/streamdeck-sample.png)

## Setting up OpenLP

1. Turn on the Remote plugin (2.4), or the remote interface in the API settings (3.x).
2. Set the listening IP address to `0.0.0.0` so that other computers can connect.
3. Use a wired network if you can.

## Setting up the connection

- **OpenLP version**: 2.4 or 3.x.
- **Address of OpenLP**: IP address or hostname. Use `127.0.0.1` if it runs on the same computer as Companion.
- **Port** (2.4 only): the port set in OpenLP. For 3.x, the module always uses the default port, 4316.
- **Username and password**: only needed if OpenLP requires a login. Without them, variables and feedbacks still work but actions don't.
- **Service item variables** and **Slide variables**: how many of the numbered variables to create, up to 50.

The module reconnects by itself when OpenLP restarts.

## Actions

- Next or previous slide, and next or previous service item
- Go to a slide or a service item by number
- Set the display mode (show, blank, theme, desktop), or toggle between blank and show
- Refresh the service items list (2.4 only)

## Feedbacks

- Display mode
- Service item active (by number)
- Slide active (by number)

## Variables

| Variable                        | Value                                           |
| ------------------------------- | ----------------------------------------------- |
| `display_mode`                  | Show, Blank, Theme or Desktop                   |
| `screen_hidden`                 | `true` while the display is blanked             |
| `slide`, `slide_tag`            | Number and tag (V1, C1, …) of the live slide    |
| `slide_current`, `slide_next`   | Text of the live slide and the one after it     |
| `slides_cnt`                    | Number of slides in the live service item       |
| `service_item`, `service_count` | Title of the live item, and the number of items |
| `si_1`, `si_2`, …               | Titles of the service items                     |
| `slide_1`, `slide_2`, …         | Text of each slide in the live item             |
| `slide_tag_1`, `slide_tag_2`, … | Tag of each slide in the live item              |
