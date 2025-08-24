import React, { useContext, ReactElement } from 'react';
import { LocalizationContext } from '../context';
import { User } from '../types';

const logoUrl = "https://parspmi.ir/uploads/c140d7143d9b4d7abbe80a36585770bc.png";

export const Header = ({ user, onLogout }: { user: User, onLogout: () => void }): ReactElement => {
  const { t } = useContext(LocalizationContext);

  return React.createElement("header", null,
    React.createElement("div", { className: "header-content" },
      React.createElement("div", { className: "header-left" },
        React.createElement("img", { src: logoUrl, alt: "Company Logo", className: "header-logo" })
      ),
      React.createElement("h1", null, t('mainTitle')),
      React.createElement("div", { className: "user-info" },
        React.createElement("span", null, t('welcomeUser', { username: user.username })),
        React.createElement("button", { onClick: onLogout, className: "logout-button", "aria-label": t('logout') },
          React.createElement("span", { className: "material-symbols-outlined" }, "logout")
        )
      )
    )
  );
};

export const Footer = (): ReactElement => {
  const { t } = useContext(LocalizationContext);
  return React.createElement("footer", null,
    React.createElement("p", null, t('footerText'))
  );
};